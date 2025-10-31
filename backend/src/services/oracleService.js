const axios = require('axios');

class OracleService {
  constructor() {
    this.weatherApiKey = process.env.OPENWEATHER_API_KEY || 'demo';
    this.baseUrl = 'https://api.openweathermap.org/data/2.5';
  }

  /**
   * Get real weather data from OpenWeather API
   */
  async getWeatherData(lat, lon) {
    try {
      console.log(`🌤️ Fetching weather data for coordinates: ${lat}, ${lon}`);

      if (this.weatherApiKey === 'demo') {
        return this.getMockWeatherData(lat, lon);
      }

      const response = await axios.get(`${this.baseUrl}/weather`, {
        params: {
          lat: lat,
          lon: lon,
          appid: this.weatherApiKey,
          units: 'metric'
        }
      });

      const data = response.data;

      return {
        temperature: data.main.temp,
        humidity: data.main.humidity,
        rainfall: data.rain ? data.rain['1h'] || 0 : 0,
        windSpeed: data.wind.speed,
        location: data.name,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Failed to fetch weather data:', error.message);
      return this.getMockWeatherData(lat, lon);
    }
  }

  /**
   * Get mock weather data for testing
   */
  getMockWeatherData(lat, lon) {
    console.log('🔧 Using mock weather data (no API key configured)');

    const baseTemp = 20 + (lat * 0.1); // Temperature varies with latitude
    const temperature = baseTemp + (Math.random() * 10 - 5); // ±5°C variation
    const humidity = 50 + Math.random() * 50; // 50-100%
    const rainfall = Math.random() * 50; // 0-50mm (can be high for testing claims)
    const windSpeed = Math.random() * 20; // 0-20 m/s

    return {
      temperature: Math.round(temperature * 10) / 10,
      humidity: Math.round(humidity),
      rainfall: Math.round(rainfall * 10) / 10,
      windSpeed: Math.round(windSpeed * 10) / 10,
      location: `Lat:${lat.toFixed(2)}, Lon:${lon.toFixed(2)}`,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Check if weather conditions trigger a claim
   */
  checkClaimTrigger(weatherData, triggerCondition) {
    try {
      console.log(`🔍 Checking claim trigger: ${triggerCondition}`);

      if (!weatherData || !triggerCondition) {
        return false;
      }

      if (triggerCondition.includes('<200mm rainfall')) {
        return weatherData.rainfall < 200;
      }

      if (triggerCondition.includes('<150mm rainfall')) {
        return weatherData.rainfall < 150;
      }

      if (triggerCondition.includes('>35°C temperature')) {
        return weatherData.temperature > 35;
      }

      if (triggerCondition.includes('<0°C temperature')) {
        return weatherData.temperature < 0;
      }

      if (triggerCondition.includes('>50km/h wind')) {
        return weatherData.windSpeed > 50;
      }

      return false;
    } catch (error) {
      console.error('❌ Failed to check claim trigger:', error);
      return false;
    }
  }

  /**
   * Simulate IoT sensor data
   */
  getIoTSensorData(sensorId, cropType) {
    console.log(`📡 Simulating IoT sensor data for ${cropType}`);

    const mockData = {
      soilMoisture: 30 + Math.random() * 40, // 30-70%
      soilTemperature: 15 + Math.random() * 15, // 15-30°C
      leafWetness: Math.random() * 100, // 0-100%
      pestActivity: Math.random() * 10, // 0-10 (scale)
      timestamp: new Date().toISOString()
    };

    return mockData;
  }

  /**
   * Aggregate multiple weather sources
   */
  async getAggregatedWeatherData(locations) {
    const results = [];

    for (const location of locations) {
      try {
        const data = await this.getWeatherData(location.lat, location.lon);
        results.push({
          ...data,
          source: location.source || 'unknown',
          weight: location.weight || 1
        });
      } catch (error) {
        console.error(`Failed to get weather for location:`, location, error);
      }
    }

    if (results.length === 0) return null;

    const aggregated = {
      temperature: results.reduce((sum, r) => sum + r.temperature * r.weight, 0) / results.reduce((sum, r) => sum + r.weight, 0),
      humidity: results.reduce((sum, r) => sum + r.humidity * r.weight, 0) / results.reduce((sum, r) => sum + r.weight, 0),
      rainfall: Math.max(...results.map(r => r.rainfall)), // Take maximum rainfall
      windSpeed: results.reduce((sum, r) => sum + r.windSpeed * r.weight, 0) / results.reduce((sum, r) => sum + r.weight, 0),
      location: 'Aggregated',
      timestamp: new Date().toISOString(),
      sources: results.length
    };

    return aggregated;
  }
}

module.exports = new OracleService();
