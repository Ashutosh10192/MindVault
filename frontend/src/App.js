// src/App.js
import React from 'react';
import './App.css';
import Upload from './components/upload.js';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>AI-Powered Learning & IQ Assessment App</h1>
        <p>Welcome! Yahan se aap PDF upload karke apna learning & IQ test kar sakte hain.</p>
      </header>
      
      <Upload /> 
      
    </div>
  );
}

export default App;