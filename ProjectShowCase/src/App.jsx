import { BrowserRouter } from "react-router-dom";
import "./App.css";
import AppRoutes from "./navigation/AppRoutes.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
