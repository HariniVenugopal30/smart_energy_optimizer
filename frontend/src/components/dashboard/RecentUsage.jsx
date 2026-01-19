import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { format, parseISO } from 'date-fns'

const RecentUsage = ({ recentUsage, userType }) => {
  // Add error handling and data validation
  if (!recentUsage || !recentUsage.dailyUsage || typeof recentUsage.dailyUsage !== 'object') {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Recent Usage</h2>
        <div className="text-center py-8 text-gray-500">
          <p>No usage data available</p>
        </div>
      </div>
    )
  }

  try {
    const chartData = Object.entries(recentUsage.dailyUsage)
      .map(([date, stats]) => {
        // Validate date and stats
        if (!date || !stats || typeof stats !== 'object') {
          return null
        }
        
        try {
          return {
            date: format(parseISO(date), 'MMM dd'),
            energyUsed: Math.round((stats.energyUsed || 0) / 1000 * 100) / 100, // Convert to kWh
            cost: stats.cost || 0,
            deviceCount: stats.deviceCount || 0
          }
        } catch (dateError) {
          console.warn('Invalid date in recent usage data:', date)
          return null
        }
      })
      .filter(item => item !== null) // Remove invalid entries
      .sort((a, b) => new Date(a.date) - new Date(b.date))

    if (chartData.length === 0) {
      return (
        <div className="p-4 text-center text-gray-500">
          <p>No valid usage data available</p>
        </div>
      )
    }

    const CustomTooltip = ({ active, payload, label }) => {
      if (active && payload && payload.length) {
        const data = payload[0].payload
        return (
          <div className="bg-white p-3 border rounded-lg shadow-lg">
            <p className="font-medium">{label}</p>
            <p className="text-blue-600">
              Energy Used: {data.energyUsed} kWh
            </p>
            <p className="text-gray-600">
              Devices: {data.deviceCount}
            </p>
            {data.cost > 0 && (
              <p className="text-gray-600">
                Cost: ${data.cost.toFixed(2)}
              </p>
            )}
          </div>
        )
      }
      return null
    }

    return (
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="date" 
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              stroke="#6b7280"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              label={{ value: 'kWh', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="energyUsed" 
              fill="#3b82f6"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    )
  } catch (error) {
    console.error('Error rendering RecentUsage chart:', error)
    return (
      <div className="p-4 text-center text-red-500">
        <p>Error loading usage data</p>
      </div>
    )
  }
}

export default RecentUsage
