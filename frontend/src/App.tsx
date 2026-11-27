import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import About from "./pages/About";
import Dashboard from "./pages/Dashboard";
import Datasets from "./pages/Datasets";
import Exploration from "./pages/Exploration";
import Models from "./pages/Models";
import Predictions from "./pages/Predictions";
import Training from "./pages/Training";

export default function App() {
  return <Routes><Route element={<Layout />}><Route index element={<Dashboard />} /><Route path="datasets" element={<Datasets />} /><Route path="exploration" element={<Exploration />} /><Route path="training" element={<Training />} /><Route path="predictions" element={<Predictions />} /><Route path="models" element={<Models />} /><Route path="about" element={<About />} /><Route path="*" element={<Dashboard />} /></Route></Routes>;
}
