import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import InvoiceDashboard from './pages/InvoiceDashboard';
import CustomerProfile  from './pages/CustomerProfile';
import Summary          from './pages/Summary';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/"              element={<InvoiceDashboard />} />
        <Route path="/customers/:id" element={<CustomerProfile />} />
        <Route path="/summary"       element={<Summary />} />
      </Routes>
    </Layout>
  );
}
