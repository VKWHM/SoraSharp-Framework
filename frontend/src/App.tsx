import React, {createContext, useEffect, useState} from 'react';
import {darkModeContext} from "./components/elements/DarkModeToggle";
import {authContext, RequireAuth} from "./authentication";
import {BrowserRouter, Routes, Route} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import axios from "axios";
import Controll from "./pages/Controll";
import {Alert} from "@material-tailwind/react";

axios.defaults.xsrfCookieName = "csrftoken";
axios.defaults.xsrfHeaderName = "X-CSRFToken";
axios.defaults.withCredentials = true;

export const alertContext = createContext( (text: string) => {} )

function App() {
    const [authenticated, setAuthenticated] = useState<boolean>(Boolean(Number(sessionStorage.getItem("authenticated"))) ?? false);
    const [darkMode, setDarkMode] = useState<boolean>(Boolean(Number(localStorage.getItem("dark_mode"))))
    const [alert, setAlert] = useState({
        open: false,
        text: "",
    });
    const handleOpen = (text: string) => {
        setAlert({
                    open: true,
                    text,
                })
        setTimeout(() => {
            setAlert({
                open: false,
                text: "",
            })
        }, 5000);
    }
    useEffect(() => {
        sessionStorage.setItem("authenticated", Number(authenticated).toString());
    }, [authenticated])
  return (
      <BrowserRouter>
          <Alert open={alert.open} onClose={() => setAlert({open: false, text:""})} className={'absolute z-50 max-w-[calc(100%/2)] !w-fit top-[10%] left-[1%] bg-red-800/80'} >{alert.text}</Alert>
          <authContext.Provider value={{authenticated, setAuthenticated}} >
              <darkModeContext.Provider value={{darkMode, setDarkMode}}>
                  <alertContext.Provider value={handleOpen}>
                      <Routes>
                          <Route path="dashboard" element={<RequireAuth><Dashboard /></RequireAuth>}/>
                          <Route path="controll/:id" element={<RequireAuth><Controll /></RequireAuth>} />
                          <Route path="*" element={<Login />} />
                      </Routes>
                  </alertContext.Provider>
              </darkModeContext.Provider>
          </authContext.Provider>
      </BrowserRouter>
  );
}

export default App;
