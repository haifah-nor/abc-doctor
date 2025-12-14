import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Login from './components/Login';
import DoctorDashboard from './components/DoctorDashboard';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Wrap handlers with useCallback to prevent recreation
  const handleLogin = useCallback((token, role, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('userRole', role);
    localStorage.setItem('userData', JSON.stringify(userData));
    setIsAuthenticated(true);
    setUserRole(role);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userData');
    setIsAuthenticated(false);
    setUserRole(null);
  }, []);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    const userData = localStorage.getItem('userData');
    
    if (token && role && userData) {
      setIsAuthenticated(true);
      setUserRole(role);
    }
    
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <Router>
      <div className="App">
        <Routes>
          <Route 
            path="/login" 
            element={
              <Login 
                onLogin={handleLogin} 
                isAuthenticated={isAuthenticated} 
              />
            } 
          />
          
          <Route 
            path="/dashboard" 
            element={
              <DoctorDashboard 
                onLogout={handleLogout} 
                isAuthenticated={isAuthenticated}
                userRole={userRole}
              />
            } 
          />
          
          <Route 
            path="/" 
            element={
              isAuthenticated ? (
                <DoctorDashboard 
                  onLogout={handleLogout} 
                  isAuthenticated={isAuthenticated}
                  userRole={userRole}
                />
              ) : (
                <Login 
                  onLogin={handleLogin} 
                  isAuthenticated={isAuthenticated} 
                />
              )
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;