import {useEffect, useState} from 'react';
import {RequireAuth} from "$/components/utils/Authentication";
import {BrowserRouter, Route, Routes} from "react-router-dom";
import Login from "$/pages/Login";
import Dashboard from "$/pages/Dashboard";
import axios from "axios";
import Control from "$/pages/Control.tsx";
import {authContext, darkModeContext} from "$/components/utils/Contexts";
import ResetPassword from "$/pages/ResetPassword";
import {AlertProvider, AlertsBar} from "$/components/elements/Alert.tsx";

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
      <AlertProvider>
          <AlertsBar />
          <BrowserRouter>
              <authContext.Provider value={{authenticated, setAuthenticated}} >
                  <darkModeContext.Provider value={{darkMode, setDarkMode}}>
                      <Routes>
                          {/*TODO: Add page for non-privileged users*/}
                          <Route path="dashboard" element={<RequireAuth check_password_reset={true}><Dashboard /></RequireAuth>}/>
                          <Route path="control/:id" element={<RequireAuth check_password_reset={true}><Control /></RequireAuth>} />
                          <Route path="/reset_password" element={<RequireAuth check_password_reset={false}><ResetPassword /></RequireAuth>} />
                          <Route path="*" element={<Login />} />
                      </Routes>
                  </darkModeContext.Provider>
              </authContext.Provider>
          </BrowserRouter>
      </AlertProvider>
  );
}

export default App;
