import React, {useEffect, useState} from 'react';
import {authContext, RequireAuth} from "./authentication";
import {BrowserRouter, Routes, Route} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import axios from "axios";

axios.defaults.xsrfCookieName = "csrftoken";
axios.defaults.xsrfHeaderName = "X-CSRFToken";
axios.defaults.withCredentials = true;
function App() {
    const [authenticated, setAuthenticated] = useState<boolean>(Boolean(Number(sessionStorage.getItem("authenticated"))) ?? false);
    useEffect(() => {
        sessionStorage.setItem("authenticated", Number(authenticated).toString());
    }, [authenticated])
  return (
      <BrowserRouter>
          <authContext.Provider value={{authenticated, setAuthenticated}} >
          <Routes>
                  <Route path="dashboard" element={<RequireAuth><Dashboard /></RequireAuth>}/>
                  <Route path="controll" element={<RequireAuth><h1>Vehicle Controller Page</h1></RequireAuth>} />
                  <Route path="*" element={<Login />} />
          </Routes>
          </authContext.Provider>
      </BrowserRouter>
  );
}

export default App;
