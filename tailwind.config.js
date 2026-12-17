/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'selector',
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 绿叶主题主色（与 App.vue 中 naive-ui themeOverrides 保持一致）
        leaf: {
          50: '#effdf4',
          100: '#d9fbe6',
          200: '#b5f4cf',
          300: '#7ee8ad',
          400: '#41d383',
          500: '#1bb964',
          600: '#10994f',
          700: '#107842',
          800: '#125f38',
          900: '#114e30',
          950: '#032c18',
        },
        // 页面底色
        paper: {
          DEFAULT: '#f5f8f5',
          dark: '#0e1411',
        },
        ink: {
          card: '#151c18',
          line: '#24302a',
        },
      },
      fontFamily: {
        sans: [
          'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI',
          'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC',
          'sans-serif',
        ],
      },
      boxShadow: {
        custom: '0px 4px 6px -1px rgba(0, 0, 0, 0.04)',
        leaf: '0 1px 2px rgba(16, 60, 35, .04), 0 8px 24px -8px rgba(16, 60, 35, .10)',
        'leaf-lg': '0 2px 4px rgba(16, 60, 35, .04), 0 24px 48px -16px rgba(16, 60, 35, .18)',
      },
      keyframes: {
        slide: {
          '0%': { opacity: .9 },
          '10%': { opacity: 1 },
          '50%': { opacity: 1, transform: 'scale(1.4)' },
          '100%': { opacity: 1, transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        sway: {
          '0%, 100%': { transform: 'rotate(-4deg)' },
          '50%': { transform: 'rotate(4deg)' },
        },
        'fade-up': {
          from: { opacity: 0, transform: 'translateY(12px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      },
      animation: {
        slide: 'slide 80s 1 ease both',
        float: 'float 6s ease-in-out infinite',
        sway: 'sway 7s ease-in-out infinite',
        'fade-up': 'fade-up .6s ease both',
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
