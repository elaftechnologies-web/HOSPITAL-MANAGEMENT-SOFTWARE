import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, TrendingUp, TrendingDown, Minus } from 'lucide-react'

// Color theme definitions matching category standards
const COLOR_SCHEMES = {
  blue: {
    badgeBg: '#eff6ff',
    badgeBorder: '#bfdbfe',
    badgeText: '#1d4ed8',
    iconBg: 'linear-gradient(135deg, #2563eb, #3b82f6)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#3b82f6',
    glow: 'rgba(37, 99, 235, 0.15)',
    arrowColor: '#2563eb'
  },
  green: {
    badgeBg: '#ecfdf5',
    badgeBorder: '#a7f3d0',
    badgeText: '#047857',
    iconBg: 'linear-gradient(135deg, #10b981, #059669)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#10b981',
    glow: 'rgba(16, 185, 129, 0.15)',
    arrowColor: '#059669'
  },
  red: {
    badgeBg: '#fff1f2',
    badgeBorder: '#fecdd3',
    badgeText: '#be123c',
    iconBg: 'linear-gradient(135deg, #f43f5e, #e11d48)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.15)',
    arrowColor: '#e11d48'
  },
  purple: {
    badgeBg: '#f5f3ff',
    badgeBorder: '#ddd6fe',
    badgeText: '#6d28d9',
    iconBg: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#8b5cf6',
    glow: 'rgba(139, 92, 246, 0.15)',
    arrowColor: '#7c3aed'
  },
  teal: {
    badgeBg: '#f0fdfa',
    badgeBorder: '#99f6e4',
    badgeText: '#0f766e',
    iconBg: 'linear-gradient(135deg, #14b8a6, #0d9488)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#14b8a6',
    glow: 'rgba(20, 184, 166, 0.15)',
    arrowColor: '#0d9488'
  },
  sky: {
    badgeBg: '#f0f9ff',
    badgeBorder: '#bae6fd',
    badgeText: '#0369a1',
    iconBg: 'linear-gradient(135deg, #0284c7, #0369a1)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#0284c7',
    glow: 'rgba(2, 132, 199, 0.15)',
    arrowColor: '#0369a1'
  },
  amber: {
    badgeBg: '#fffbeb',
    badgeBorder: '#fde68a',
    badgeText: '#b45309',
    iconBg: 'linear-gradient(135deg, #f59e0b, #d97706)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.15)',
    arrowColor: '#d97706'
  },
  rose: {
    badgeBg: '#fff1f2',
    badgeBorder: '#fecdd3',
    badgeText: '#9f1239',
    iconBg: 'linear-gradient(135deg, #fb7185, #e11d48)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.15)',
    arrowColor: '#e11d48'
  },
  indigo: {
    badgeBg: '#eef2ff',
    badgeBorder: '#c7d2fe',
    badgeText: '#3730a3',
    iconBg: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    iconColor: '#ffffff',
    valueColor: '#0f172a',
    accentBorder: '#6366f1',
    glow: 'rgba(99, 102, 241, 0.15)',
    arrowColor: '#4f46e5'
  }
}

export default function ClickableStatCard({
  title,
  value,
  subtext,
  trend,
  icon: Icon,
  color = 'blue',
  link,
  onClick,
  badge
}) {
  const navigate = useNavigate()
  const [isHovered, setIsHovered] = useState(false)

  const scheme = COLOR_SCHEMES[color] || COLOR_SCHEMES.blue

  const handleClick = (e) => {
    if (onClick) {
      onClick(e)
    } else if (link) {
      navigate(link)
    }
  }

  return (
    <div
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '1.25rem 1.4rem',
        border: `1.5px solid ${isHovered ? scheme.accentBorder : '#e2e8f0'}`,
        boxShadow: isHovered
          ? `0 12px 30px ${scheme.glow}, 0 4px 12px rgba(0,0,0,0.04)`
          : '0 4px 20px rgba(15, 23, 42, 0.04)',
        transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        cursor: 'pointer',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justify: 'space-between'
      }}
    >
      {/* Top Accent Strip on Hover */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: scheme.iconBg,
          opacity: isHovered ? 1 : 0,
          transition: 'opacity 0.2s ease'
        }}
      />

      {/* Top Row: Icon Badge + Category Badge / Arrow */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: '12px',
            background: scheme.iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 4px 14px ${scheme.glow}`,
            transition: 'transform 0.2s ease',
            transform: isHovered ? 'scale(1.08)' : 'scale(1)'
          }}
        >
          {Icon && <Icon size={22} color={scheme.iconColor} />}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {badge && (
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '12px',
                background: scheme.badgeBg,
                color: scheme.badgeText,
                border: `1px solid ${scheme.badgeBorder}`
              }}
            >
              {badge}
            </span>
          )}

          {/* Actionable Hover Arrow Indicator */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              fontSize: '0.78rem',
              fontWeight: 700,
              color: scheme.arrowColor,
              opacity: isHovered ? 1 : 0.6,
              transform: isHovered ? 'translateX(2px)' : 'translateX(0)',
              transition: 'all 0.2s ease'
            }}
          >
            <span style={{ fontSize: '0.73rem', display: isHovered ? 'inline' : 'none' }}>View</span>
            <ArrowRight size={16} />
          </div>
        </div>
      </div>

      {/* Middle Row: Value */}
      <div
        style={{
          fontSize: '1.95rem',
          fontWeight: 800,
          color: scheme.valueColor,
          fontFamily: 'var(--font-family-heading)',
          lineHeight: 1.15,
          marginBottom: '0.2rem',
          letterSpacing: '-0.02em'
        }}
      >
        {value}
      </div>

      {/* Bottom Row: Label & Subtext/Trend */}
      <div>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
          {title}
        </div>

        {(subtext || trend) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', marginTop: '0.25rem' }}>
            {trend && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: '6px',
                  background: trend.type === 'up' ? '#dcfce7' : trend.type === 'down' ? '#fee2e2' : '#f1f5f9',
                  color: trend.type === 'up' ? '#15803d' : trend.type === 'down' ? '#b91c1c' : '#475569'
                }}
              >
                {trend.type === 'up' && <TrendingUp size={12} />}
                {trend.type === 'down' && <TrendingDown size={12} />}
                {trend.type === 'neutral' && <Minus size={12} />}
                {trend.text}
              </span>
            )}
            {subtext && (
              <span style={{ color: '#64748b', fontWeight: 500 }}>
                {subtext}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
