import * as tf from '@tensorflow/tfjs';
import * as dfd from 'danfojs';
import { CandlestickData, preprocessStockData } from './realTimeApi';

// Initialize TensorFlow.js
tf.ready().then(() => {
  console.log('TensorFlow.js is ready!');
});

export interface PredictionResult {
  nextDayPrice: number;
  confidence: number;
  trend: 'bullish' | 'bearish' | 'neutral';
  priceTargets: {
    support: number;
    resistance: number;
    target: number;
  };
  technicalSignals: {
    rsi: number;
    macd: number;
    bollingerPosition: number;
  };
  modelAccuracy: number;
}

export interface LSTMPrediction extends PredictionResult {
  sequencePredictions: number[];
  volatilityForecast: number;
}

export interface LogisticRegressionPrediction extends PredictionResult {
  probabilityUp: number;
  probabilityDown: number;
  classificationConfidence: number;
}

// LSTM Model for Price Prediction
export class LSTMPredictor {
  private model: tf.LayersModel | null = null;
  private scaler: { min: number; max: number } | null = null;
  private sequenceLength = 60;

  async buildModel(inputShape: number[]): Promise<void> {
    this.model = tf.sequential({
      layers: [
        tf.layers.lstm({
          units: 50,
          returnSequences: true,
          inputShape: inputShape
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.lstm({
          units: 50,
          returnSequences: true
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.lstm({
          units: 50,
          returnSequences: false
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 25 }),
        tf.layers.dense({ units: 1 })
      ]
    });

    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae']
    });
  }

  private normalizeData(data: number[]): { normalized: number[], scaler: { min: number; max: number } } {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const normalized = data.map(val => (val - min) / (max - min));
    return { normalized, scaler: { min, max } };
  }

  private denormalizeData(normalizedData: number[], scaler: { min: number; max: number }): number[] {
    return normalizedData.map(val => val * (scaler.max - scaler.min) + scaler.min);
  }

  private createSequences(data: number[], sequenceLength: number): { X: number[][], y: number[] } {
    const X: number[][] = [];
    const y: number[] = [];

    for (let i = sequenceLength; i < data.length; i++) {
      X.push(data.slice(i - sequenceLength, i));
      y.push(data[i]);
    }

    return { X, y };
  }

  async trainModel(stockData: CandlestickData[]): Promise<number> {
    try {
      const prices = stockData.map(d => d.close);
      const { normalized, scaler } = this.normalizeData(prices);
      this.scaler = scaler;

      const { X, y } = this.createSequences(normalized, this.sequenceLength);
      
      if (X.length === 0) {
        throw new Error('Insufficient data for training');
      }

      const xTensor = tf.tensor3d(X.map(seq => seq.map(val => [val])));
      const yTensor = tf.tensor2d(y, [y.length, 1]);

      await this.buildModel([this.sequenceLength, 1]);

      const history = await this.model!.fit(xTensor, yTensor, {
        epochs: 50,
        batchSize: 32,
        validationSplit: 0.2,
        verbose: 0
      });

      xTensor.dispose();
      yTensor.dispose();

      const finalLoss = history.history.loss[history.history.loss.length - 1] as number;
      return 1 - finalLoss; // Convert loss to accuracy approximation
    } catch (error) {
      console.error('Error training LSTM model:', error);
      throw error;
    }
  }

  async predict(stockData: CandlestickData[]): Promise<LSTMPrediction> {
    try {
      if (!this.model || !this.scaler) {
        throw new Error('Model not trained');
      }

      const df = preprocessStockData(stockData);
      const prices = stockData.map(d => d.close);
      const { normalized } = this.normalizeData(prices);

      if (normalized.length < this.sequenceLength) {
        throw new Error('Insufficient data for prediction');
      }

      const lastSequence = normalized.slice(-this.sequenceLength);
      const inputTensor = tf.tensor3d([lastSequence.map(val => [val])]);

      const prediction = this.model.predict(inputTensor) as tf.Tensor;
      const predictionValue = await prediction.data();
      const denormalizedPrediction = this.denormalizeData([predictionValue[0]], this.scaler)[0];

      inputTensor.dispose();
      prediction.dispose();

      const currentPrice = prices[prices.length - 1];
      const priceChange = denormalizedPrediction - currentPrice;
      const percentChange = (priceChange / currentPrice) * 100;

      // Calculate technical signals
      const rsi = df['rsi'].values[df.shape[0] - 1] as number;
      const macd = df['macd'].values[df.shape[0] - 1] as number;
      const bbUpper = df['bb_upper'].values[df.shape[0] - 1] as number;
      const bbLower = df['bb_lower'].values[df.shape[0] - 1] as number;
      const bollingerPosition = (currentPrice - bbLower) / (bbUpper - bbLower);

      // Calculate volatility
      const returns = prices.slice(1).map((price, i) => Math.log(price / prices[i]));
      const volatility = Math.sqrt(returns.reduce((sum, ret) => sum + ret * ret, 0) / returns.length) * Math.sqrt(252);

      return {
        nextDayPrice: denormalizedPrediction,
        confidence: Math.min(95, Math.max(60, 85 - Math.abs(percentChange) * 2)),
        trend: percentChange > 1 ? 'bullish' : percentChange < -1 ? 'bearish' : 'neutral',
        priceTargets: {
          support: currentPrice * 0.98,
          resistance: currentPrice * 1.02,
          target: denormalizedPrediction
        },
        technicalSignals: {
          rsi: rsi || 50,
          macd: macd || 0,
          bollingerPosition: bollingerPosition || 0.5
        },
        modelAccuracy: 0.78, // Placeholder - would be calculated from validation
        sequencePredictions: [denormalizedPrediction],
        volatilityForecast: volatility
      };
    } catch (error) {
      console.error('Error making LSTM prediction:', error);
      throw error;
    }
  }
}

// Logistic Regression Model for Direction Prediction
export class LogisticRegressionPredictor {
  private model: tf.LayersModel | null = null;
  private featureScaler: { mean: number[]; std: number[] } | null = null;

  async buildModel(inputFeatures: number): Promise<void> {
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({
          units: 64,
          activation: 'relu',
          inputShape: [inputFeatures]
        }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: 1,
          activation: 'sigmoid'
        })
      ]
    });

    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });
  }

  private extractFeatures(stockData: CandlestickData[]): number[][] {
    const df = preprocessStockData(stockData);
    const features: number[][] = [];

    for (let i = 20; i < stockData.length - 1; i++) {
      const feature = [
        df['rsi'].values[i] as number || 50,
        df['macd'].values[i] as number || 0,
        df['sma20'].values[i] as number || stockData[i].close,
        df['sma50'].values[i] as number || stockData[i].close,
        df['bb_upper'].values[i] as number || stockData[i].close * 1.02,
        df['bb_lower'].values[i] as number || stockData[i].close * 0.98,
        stockData[i].volume / 1000000, // Volume in millions
        (stockData[i].high - stockData[i].low) / stockData[i].close, // Volatility proxy
      ];
      features.push(feature);
    }

    return features;
  }

  private createLabels(stockData: CandlestickData[]): number[] {
    const labels: number[] = [];
    
    for (let i = 20; i < stockData.length - 1; i++) {
      const currentPrice = stockData[i].close;
      const nextPrice = stockData[i + 1].close;
      labels.push(nextPrice > currentPrice ? 1 : 0); // 1 for up, 0 for down
    }

    return labels;
  }

  private standardizeFeatures(features: number[][]): { standardized: number[][], scaler: { mean: number[]; std: number[] } } {
    const numFeatures = features[0].length;
    const mean = new Array(numFeatures).fill(0);
    const std = new Array(numFeatures).fill(1);

    // Calculate mean
    for (let j = 0; j < numFeatures; j++) {
      mean[j] = features.reduce((sum, row) => sum + row[j], 0) / features.length;
    }

    // Calculate standard deviation
    for (let j = 0; j < numFeatures; j++) {
      const variance = features.reduce((sum, row) => sum + Math.pow(row[j] - mean[j], 2), 0) / features.length;
      std[j] = Math.sqrt(variance) || 1;
    }

    // Standardize features
    const standardized = features.map(row => 
      row.map((val, j) => (val - mean[j]) / std[j])
    );

    return { standardized, scaler: { mean, std } };
  }

  async trainModel(stockData: CandlestickData[]): Promise<number> {
    try {
      const features = this.extractFeatures(stockData);
      const labels = this.createLabels(stockData);

      if (features.length === 0 || labels.length === 0) {
        throw new Error('Insufficient data for training');
      }

      const { standardized, scaler } = this.standardizeFeatures(features);
      this.featureScaler = scaler;

      const xTensor = tf.tensor2d(standardized);
      const yTensor = tf.tensor2d(labels, [labels.length, 1]);

      await this.buildModel(features[0].length);

      const history = await this.model!.fit(xTensor, yTensor, {
        epochs: 100,
        batchSize: 32,
        validationSplit: 0.2,
        verbose: 0
      });

      xTensor.dispose();
      yTensor.dispose();

      const finalAccuracy = history.history.acc[history.history.acc.length - 1] as number;
      return finalAccuracy;
    } catch (error) {
      console.error('Error training Logistic Regression model:', error);
      throw error;
    }
  }

  async predict(stockData: CandlestickData[]): Promise<LogisticRegressionPrediction> {
    try {
      if (!this.model || !this.featureScaler) {
        throw new Error('Model not trained');
      }

      const features = this.extractFeatures(stockData);
      if (features.length === 0) {
        throw new Error('Insufficient data for prediction');
      }

      const lastFeature = features[features.length - 1];
      const standardizedFeature = lastFeature.map((val, j) => 
        (val - this.featureScaler!.mean[j]) / this.featureScaler!.std[j]
      );

      const inputTensor = tf.tensor2d([standardizedFeature]);
      const prediction = this.model.predict(inputTensor) as tf.Tensor;
      const probabilityUp = (await prediction.data())[0];
      const probabilityDown = 1 - probabilityUp;

      inputTensor.dispose();
      prediction.dispose();

      const currentPrice = stockData[stockData.length - 1].close;
      const df = preprocessStockData(stockData);
      
      // Calculate technical signals
      const rsi = df['rsi'].values[df.shape[0] - 1] as number;
      const macd = df['macd'].values[df.shape[0] - 1] as number;
      const bbUpper = df['bb_upper'].values[df.shape[0] - 1] as number;
      const bbLower = df['bb_lower'].values[df.shape[0] - 1] as number;
      const bollingerPosition = (currentPrice - bbLower) / (bbUpper - bbLower);

      // Estimate next day price based on probability and historical volatility
      const returns = stockData.slice(-20).map((d, i, arr) => 
        i > 0 ? Math.log(d.close / arr[i-1].close) : 0
      ).slice(1);
      const avgReturn = returns.reduce((sum, ret) => sum + ret, 0) / returns.length;
      const volatility = Math.sqrt(returns.reduce((sum, ret) => sum + ret * ret, 0) / returns.length);
      
      const expectedReturn = probabilityUp > 0.5 ? Math.abs(avgReturn) : -Math.abs(avgReturn);
      const nextDayPrice = currentPrice * Math.exp(expectedReturn);

      return {
        nextDayPrice,
        confidence: Math.max(probabilityUp, probabilityDown) * 100,
        trend: probabilityUp > 0.6 ? 'bullish' : probabilityUp < 0.4 ? 'bearish' : 'neutral',
        priceTargets: {
          support: currentPrice * 0.98,
          resistance: currentPrice * 1.02,
          target: nextDayPrice
        },
        technicalSignals: {
          rsi: rsi || 50,
          macd: macd || 0,
          bollingerPosition: bollingerPosition || 0.5
        },
        modelAccuracy: 0.72, // Placeholder - would be calculated from validation
        probabilityUp,
        probabilityDown,
        classificationConfidence: Math.abs(probabilityUp - 0.5) * 2
      };
    } catch (error) {
      console.error('Error making Logistic Regression prediction:', error);
      throw error;
    }
  }
}

// Ensemble Predictor combining both models
export class EnsemblePredictor {
  private lstmPredictor = new LSTMPredictor();
  private logisticPredictor = new LogisticRegressionPredictor();

  async trainModels(stockData: CandlestickData[]): Promise<{ lstmAccuracy: number; logisticAccuracy: number }> {
    try {
      const [lstmAccuracy, logisticAccuracy] = await Promise.all([
        this.lstmPredictor.trainModel(stockData),
        this.logisticPredictor.trainModel(stockData)
      ]);

      return { lstmAccuracy, logisticAccuracy };
    } catch (error) {
      console.error('Error training ensemble models:', error);
      throw error;
    }
  }

  async predict(stockData: CandlestickData[]): Promise<{
    lstm: LSTMPrediction;
    logistic: LogisticRegressionPrediction;
    ensemble: PredictionResult;
  }> {
    try {
      const [lstmPrediction, logisticPrediction] = await Promise.all([
        this.lstmPredictor.predict(stockData),
        this.logisticPredictor.predict(stockData)
      ]);

      // Combine predictions with weighted average
      const lstmWeight = 0.6;
      const logisticWeight = 0.4;

      const ensemblePrice = (lstmPrediction.nextDayPrice * lstmWeight) + 
                           (logisticPrediction.nextDayPrice * logisticWeight);
      
      const ensembleConfidence = (lstmPrediction.confidence * lstmWeight) + 
                                (logisticPrediction.confidence * logisticWeight);

      const currentPrice = stockData[stockData.length - 1].close;
      const priceChange = (ensemblePrice - currentPrice) / currentPrice * 100;

      const ensemblePrediction: PredictionResult = {
        nextDayPrice: ensemblePrice,
        confidence: ensembleConfidence,
        trend: priceChange > 1 ? 'bullish' : priceChange < -1 ? 'bearish' : 'neutral',
        priceTargets: {
          support: Math.min(lstmPrediction.priceTargets.support, logisticPrediction.priceTargets.support),
          resistance: Math.max(lstmPrediction.priceTargets.resistance, logisticPrediction.priceTargets.resistance),
          target: ensemblePrice
        },
        technicalSignals: {
          rsi: (lstmPrediction.technicalSignals.rsi + logisticPrediction.technicalSignals.rsi) / 2,
          macd: (lstmPrediction.technicalSignals.macd + logisticPrediction.technicalSignals.macd) / 2,
          bollingerPosition: (lstmPrediction.technicalSignals.bollingerPosition + logisticPrediction.technicalSignals.bollingerPosition) / 2
        },
        modelAccuracy: (lstmPrediction.modelAccuracy + logisticPrediction.modelAccuracy) / 2
      };

      return {
        lstm: lstmPrediction,
        logistic: logisticPrediction,
        ensemble: ensemblePrediction
      };
    } catch (error) {
      console.error('Error making ensemble prediction:', error);
      throw error;
    }
  }
}