import React, {useEffect, useState} from 'react';
import {darkModeContext} from "./components/elements/DarkModeToggle";
import {authContext, RequireAuth} from "./authentication";
import {BrowserRouter, Routes, Route} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import axios from "axios";
import Controll from "./pages/Controll";

axios.defaults.xsrfCookieName = "csrftoken";
axios.defaults.xsrfHeaderName = "X-CSRFToken";
axios.defaults.withCredentials = true;
function App() {
    const [authenticated, setAuthenticated] = useState<boolean>(Boolean(Number(sessionStorage.getItem("authenticated"))) ?? false);
    const [darkMode, setDarkMode] = useState<boolean>(Boolean(Number(localStorage.getItem("dark_mode"))))
    useEffect(() => {
        sessionStorage.setItem("authenticated", Number(authenticated).toString());
    }, [authenticated])
  return (
      <BrowserRouter>
          <authContext.Provider value={{authenticated, setAuthenticated}} >
              <darkModeContext.Provider value={{darkMode, setDarkMode}}>
                  <Routes>
                      <Route path="dashboard" element={<RequireAuth><Dashboard /></RequireAuth>}/>
                      <Route path="controll/:id" element={<RequireAuth><Controll /></RequireAuth>} />
                      <Route path="*" element={<Login />} />
                  </Routes>
              </darkModeContext.Provider>
          </authContext.Provider>
      </BrowserRouter>
  );
}

export default App;
