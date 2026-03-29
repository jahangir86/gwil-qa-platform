import React from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';

import { QaPlatformApp } from '@/qa/QaPlatformApp';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/qa/*" element={<QaPlatformApp />} />
        <Route path="/" element={<Navigate to="/qa" replace />} />
        <Route path="*" element={<Navigate to="/qa" replace />} />
      </Routes>
    </Router>
  );
}
