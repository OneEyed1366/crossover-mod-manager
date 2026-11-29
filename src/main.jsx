import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import BatchHost from './components/BatchHost'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <>
    <App />
    <BatchHost />
  </>,
)
