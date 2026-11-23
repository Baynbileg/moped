import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import AuthModal from "./components/AuthModal";
import Header from "./components/Header";
import { AuthProvider } from "./lib/auth";
import { StoreProvider } from "./lib/store";
import Home from "./pages/Home";
import ProductPage from "./pages/ProductPage";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <Header />
          <main>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/product/:id" element={<ProductPage />} />
              <Route
                path="*"
                element={
                  <p className="status">
                    Page not found. <Link to="/">Back to all products</Link>
                  </p>
                }
              />
            </Routes>
          </main>
          <AuthModal />
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;