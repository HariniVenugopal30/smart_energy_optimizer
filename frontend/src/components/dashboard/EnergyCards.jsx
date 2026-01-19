import { format } from 'date-fns'
import './EnergyCards.css'

const EnergyCards = ({ summary }) => {
  // Handle case where summary might be undefined
  if (!summary) {
    return (
      <div className="energy-cards-container">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="energy-card">
            <div className="energy-card-content">
              <div className="energy-card-header">
                <div className="energy-card-icon" style={{ backgroundColor: '#f3f4f6' }}>
                  <span>⏳</span>
                </div>
                <div className="energy-card-title">Loading...</div>
              </div>
              <div className="energy-card-value">
                <span className="energy-value">--</span>
                <span className="energy-unit">--</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const cards = [
    {
      title: 'Generated Today',
      value: `${summary.generatedToday || 0}`,
      unit: 'kWh',
      icon: '⚡'
    },
    {
      title: 'Consumed Today',
      value: `${summary.consumedToday || 0}`,
      unit: 'kWh',
      icon: '🔌'
    },
    {
      title: summary.isDeficit ? 'Deficit' : 'Surplus',
      value: `${Math.abs(summary.surplus || 0)}`,
      unit: 'kWh',
      icon: summary.isDeficit ? '⚠️' : '✅'
    },
    {
      title: 'Efficiency',
      value: `${summary.efficiency || 0}`,
      unit: '%',
      icon: '📊'
    }
  ]

  return (
    <div className="energy-cards-container">
      {cards.map((card, index) => (
        <div key={index} className="energy-card">
          <div className="energy-card-content">
            <div className="energy-card-header">
              <div className="energy-card-icon">
                <span>{card.icon}</span>
              </div>
              <div className="energy-card-title">
                {card.title}
              </div>
            </div>
            <div className="energy-card-value">
              <span className="energy-value">
                {card.value}
              </span>
              <span className="energy-unit">
                {card.unit}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default EnergyCards
