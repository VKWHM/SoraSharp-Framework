import React, {useEffect, useState} from 'react';
import {RequireAuth} from "./components/utils/Authentication";
import {BrowserRouter, Route, Routes} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import axios from "axios";
import Controll from "./pages/Controll";
import {Alert} from "@material-tailwind/react";
import {alertContext, authContext, darkModeContext} from "./components/utils/Contexts";
import ResetPassword from "./pages/ResetPassword";

axios.defaults.xsrfCookieName = "csrftoken";
axios.defaults.xsrfHeaderName = "X-CSRFToken";
axios.defaults.withCredentials = true;

function App() {
    const [authenticated, setAuthenticated] = useState<boolean>(Boolean(Number(sessionStorage.getItem("authenticated"))) ?? false);
    const [darkMode, setDarkMode] = useState<boolean>(Boolean(Number(localStorage.getItem("dark_mode"))))
    const [alert, setAlert] = useState({
        open: false,
        text: "",
        color: undefined as "blue" | "green" | "amber" | undefined,
    });
    const handleOpen = (text: string, color: undefined | "blue" | "green" | "amber" = undefined) => {
        setAlert({
                    open: true,
                    text,
                    color
                })
        setTimeout(() => {
            setAlert({
                open: false,
                text: "",
                color,
            })
        }, 5000);
    }
    useEffect(() => {
        sessionStorage.setItem("authenticated", Number(authenticated).toString());
    }, [authenticated])
  return (
      <BrowserRouter>
          {/*TODO: Allow Alert show multible different type message*/}
          <Alert open={alert.open} color={alert.color} onClose={() => setAlert({open: false, text:"", color: undefined})} className={`absolute z-50 max-w-[calc(100%/2)] !w-fit top-[10%] left-[1%] ${alert.color === undefined ? "bg-red-800/80" : ""}`} >{alert.text}</Alert>
          <authContext.Provider value={{authenticated, setAuthenticated}} >
              <darkModeContext.Provider value={{darkMode, setDarkMode}}>
                  <alertContext.Provider value={handleOpen}>
                      <Routes>
                          {/*TODO: Add page for non-privileged users*/}
                          <Route path="dashboard" element={<RequireAuth check_password_reset={true}><Dashboard /></RequireAuth>}/>
                          <Route path="controll/:id" element={<RequireAuth check_password_reset={true}><Controll /></RequireAuth>} />
                          <Route path="/reset_password" element={<RequireAuth check_password_reset={false}><ResetPassword /></RequireAuth>} />
                          <Route path="*" element={<Login />} />
                      </Routes>
                  </alertContext.Provider>
              </darkModeContext.Provider>
          </authContext.Provider>
      </BrowserRouter>
  );
}

export default App;
