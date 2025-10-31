import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Thermometer, Droplets, Wind, Sun, CloudRain, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const CropMonitoringPage = () => {
  const [selectedPolicy, setSelectedPolicy] = useState('');
  const [currentWeather, setCurrentWeather] = useState({
    temperature: 25,
    humidity: 60,
    windSpeed: 15,
    condition: 'sunny'
  });
  const [currentIoT, setCurrentIoT] = useState({
    soilMoisture: 65,
    phLevel: 6.8,
    soilTemperature: 22
  });

  const policies = [
    { id: '1', cropType: 'Wheat', area: 100, status: 'active' },
    { id: '2', cropType: 'Corn', area: 80, status: 'active' },
    { id: '3', cropType: 'Soybeans', area: 60, status: 'active' }
  ];

  const weatherHistory = [
    { date: '2024-08-25', temperature: 22, humidity: 65, windSpeed: 12 },
    { date: '2024-08-26', temperature: 24, humidity: 58, windSpeed: 18 },
    { date: '2024-08-27', temperature: 26, humidity: 52, windSpeed: 15 },
    { date: '2024-08-28', temperature: 28, humidity: 48, windSpeed: 20 },
    { date: '2024-08-29', temperature: 25, humidity: 55, windSpeed: 14 },
    { date: '2024-08-30', temperature: 23, humidity: 62, windSpeed: 16 },
    { date: '2024-08-31', temperature: 21, humidity: 68, windSpeed: 13 }
  ];

  const iotHistory = [
    { date: '2024-08-25', soilMoisture: 68, phLevel: 6.7, soilTemperature: 21 },
    { date: '2024-08-26', soilMoisture: 65, humidity: 6.8, soilTemperature: 22 },
    { date: '2024-08-27', soilMoisture: 62, phLevel: 6.9, soilTemperature: 23 },
    { date: '2024-08-28', soilMoisture: 58, phLevel: 7.0, soilTemperature: 24 },
    { date: '2024-08-29', soilMoisture: 61, phLevel: 6.9, soilTemperature: 23 },
    { date: '2024-08-30', soilMoisture: 64, phLevel: 6.8, soilTemperature: 22 },
    { date: '2024-08-31', soilMoisture: 67, phLevel: 6.7, soilTemperature: 21 }
  ];

  const getWeatherIcon = (condition) => {
    switch (condition) {
      case 'sunny':
        return <Sun className="w-8 h-8 text-yellow-500" />;
      case 'cloudy':
        return <CloudRain className="w-8 h-8 text-gray-500" />;
      case 'rainy':
        return <Droplets className="w-8 h-8 text-blue-500" />;
      default:
        return <Sun className="w-8 h-8 text-yellow-500" />;
    }
  };

  const calculateRiskScore = () => {
    let risk = 0;
    
    if (currentWeather.temperature > 30) risk += 20;
    if (currentWeather.humidity < 40) risk += 15;
    if (currentWeather.windSpeed > 25) risk += 15;
    if (currentIoT.soilMoisture < 50) risk += 25;
    if (currentIoT.phLevel < 6.0 || currentIoT.phLevel > 7.5) risk += 25;
    
    return Math.min(risk, 100);
  };

  const getRiskColor = (score) => {
    if (score <= 30) return 'text-green-600 bg-green-100';
    if (score <= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getRiskLabel = (score) => {
    if (score <= 30) return 'Low';
    if (score <= 60) return 'Medium';
    return 'High';
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Crop Monitoring</h1>
          <p className="text-gray-600">Monitor the status of your crops in real-time</p>
        </div>

        {/* Policy Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold text-gray-900">Select a policy for monitoring</h2>
            </CardHeader>
            <CardContent>
              <select
                value={selectedPolicy}
                onChange={(e) => setSelectedPolicy(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none"
              >
                <option value="">Select an insurance policy</option>
                {policies.map((policy) => (
                  <option key={policy.id} value={policy.id}>
                    {policy.cropType} - {policy.area} ha
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>
        </motion.div>

        {selectedPolicy && (
          <>
            {/* Current Conditions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold text-gray-900">Current Weather</h3>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      {getWeatherIcon(currentWeather.condition)}
                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <Thermometer className="w-5 h-5 text-red-500 mr-2" />
                            <span className="text-sm text-gray-600">Temperature</span>
                          </div>
                          <span className="font-semibold">{currentWeather.temperature}°C</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <Droplets className="w-5 h-5 text-blue-500 mr-2" />
                            <span className="text-sm text-gray-600">Humidity</span>
                          </div>
                          <span className="font-semibold">{currentWeather.humidity}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <Wind className="w-5 h-5 text-gray-500 mr-2" />
                            <span className="text-sm text-gray-600">Wind Speed</span>
                          </div>
                          <span className="font-semibold">{currentWeather.windSpeed} km/h</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold text-gray-900">IoT Data</h3>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <Droplets className="w-5 h-5 text-blue-500 mr-2" />
                          <span className="text-sm text-gray-600">Soil Moisture</span>
                        </div>
                        <span className="font-semibold">{currentIoT.soilMoisture}%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <AlertTriangle className="w-5 h-5 text-orange-500 mr-2" />
                          <span className="text-sm text-gray-600">pH Level</span>
                        </div>
                        <span className="font-semibold">{currentIoT.phLevel}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <Thermometer className="w-5 h-5 text-red-500 mr-2" />
                          <span className="text-sm text-gray-600">Soil Temperature</span>
                        </div>
                        <span className="font-semibold">{currentIoT.soilTemperature}°C</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold text-gray-900">Risk Assessment</h3>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <div className={`inline-flex items-center px-4 py-2 rounded-full text-lg font-semibold ${getRiskColor(calculateRiskScore())}`}>
                        {getRiskLabel(calculateRiskScore())}
                      </div>
                      <div className="mt-4">
                        <div className="text-3xl font-bold text-gray-900">{calculateRiskScore()}%</div>
                        <div className="text-sm text-gray-600">Risk Level</div>
                      </div>
                      <div className="mt-4 text-sm text-gray-600">
                        <p>Based on current weather conditions and IoT data</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold text-gray-900">Weather Conditions (Last 7 Days)</h3>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={weatherHistory}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Line type="monotone" dataKey="temperature" stroke="#ef4444" name="Temperature (°C)" />
                        <Line type="monotone" dataKey="humidity" stroke="#3b82f6" name="Humidity (%)" />
                        <Line type="monotone" dataKey="windSpeed" stroke="#6b7280" name="Wind Speed (km/h)" />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
              >
                <Card>
                  <CardHeader>
                    <h3 className="text-lg font-semibold text-gray-900">IoT Data (Last 7 Days)</h3>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={iotHistory}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Line type="monotone" dataKey="soilMoisture" stroke="#3b82f6" name="Soil Moisture (%)" />
                        <Line type="monotone" dataKey="phLevel" stroke="#f59e0b" name="pH Level" />
                        <Line type="monotone" dataKey="soilTemperature" stroke="#ef4444" name="Soil Temperature (°C)" />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CropMonitoringPage;

