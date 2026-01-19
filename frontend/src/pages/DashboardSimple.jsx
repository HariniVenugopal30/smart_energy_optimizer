import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line, Bar, Pie } from 'react-chartjs-2'
import './Dashboard.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  // Sample data for charts
  const energyForecastData = {
    labels: ['6 AM', '8 AM', '10 AM', '12 PM', '2 PM', '4 PM', '6 PM'],
    datasets: [
      {
        label: 'Energy Generation (kWh)',
        data: [1, 3, 4.5, 6, 5.5, 3.5, 1.5],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
      },
    ],
  }

  const deviceUsageData = {
    labels: ['Refrigerator', 'Lighting', 'Water Heater', 'Electronics', 'AC/Fans', 'Others'],
    datasets: [
      {
        data: [35, 20, 15, 12, 10, 8],
        backgroundColor: [
          '#3b82f6',
          '#ef4444',
          '#10b981',
          '#f59e0b',
          '#8b5cf6',
          '#06b6d4',
        ],
      },
    ],
  }

  const usageTrendData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [
      {
        label: 'Energy Usage (kWh)',
        data: [20, 25, 22, 28, 24, 26, 23],
        backgroundColor: 'rgba(59, 130, 246, 0.8)',
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
    },
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="page-container">
        <div className="p-6">
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome back, {user?.name}!
            </h1>
            <p className="text-gray-600">
              Here's your energy dashboard overview
            </p>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Energy Generation Forecast */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Energy Generation Forecast</h2>
              <p className="text-sm text-gray-600 mb-4">Sunny day, peak generation at 12:00</p>
              <div style={{ height: '300px' }}>
                <Line data={energyForecastData} options={chartOptions} />
              </div>
            </div>

            {/* Device Usage Breakdown */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Device Usage Breakdown</h2>
              <p className="text-sm text-gray-600 mb-4">Energy consumption by device</p>
              <div style={{ height: '300px' }}>
                <Pie data={deviceUsageData} options={chartOptions} />
              </div>
            </div>
          </div>

          {/* Usage Trend - Full Width */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Usage Trend</h2>
            <p className="text-sm text-gray-600 mb-4">Last 7 days energy consumption pattern</p>
            <div style={{ height: '300px' }}>
              <Bar data={usageTrendData} options={chartOptions} />
            </div>
          </div>

          {/* Today's Energy Forecast Bar Chart */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Today's Energy Forecast</h2>
            <p className="text-sm text-gray-600 mb-4">Hourly generation predictions (6 AM - 6 PM)</p>
            <div style={{ height: '300px' }}>
              <Bar data={energyForecastData} options={chartOptions} />
            </div>
          </div>

          {/* Recommended Usage Windows */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Recommended Usage Windows</h2>
            <p className="text-sm text-gray-600 mb-4">Best times to run your devices based on energy generation predictions</p>
            
            <div className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-green-800">8:00 - 11:00</h3>
                    <p className="text-sm text-green-600">High solar generation period (sunny)</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-green-800">High Confidence</div>
                    <div className="text-xs text-green-600">85%</div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-green-800">11:00 - 14:00</h3>
                    <p className="text-sm text-green-600">Peak solar generation (sunny)</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-green-800">High Confidence</div>
                    <div className="text-xs text-green-600">95%</div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-yellow-800">14:00 - 17:00</h3>
                    <p className="text-sm text-yellow-600">Good afternoon generation (partly-cloudy)</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-yellow-800">Medium Confidence</div>
                    <div className="text-xs text-yellow-600">80%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard