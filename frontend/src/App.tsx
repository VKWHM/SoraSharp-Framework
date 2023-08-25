import React from 'react';
import {BrowserRouter, Routes, Route} from "react-router-dom";
import Login from "./components/Pages/Login";
function App() {
  return (
      <BrowserRouter>
          <Routes>
              <Route path="" element={<Login />} />
              <Route path="dashboard" element={<h1>Dashboard</h1>} />
              <Route path="controll" element={<h1>Vehicle Controller Page</h1>} />
          </Routes>
      </BrowserRouter>
  );
}

export default App;
