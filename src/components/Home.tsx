import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import '../styles/app.scss';
import 'react-toastify/dist/ReactToastify.css';
import Dashboard from './Dashboard';
import Loading from './Loading';
import AppErrorBoundary from './common/AppErrorBoundary';
import { useAuthContext } from '../states/AuthContext';
import RequiredAuth from '../states/RequiredAuth';

// Route pages are code-split so each one loads only when visited.
const named = <T extends Record<string, any>, K extends keyof T>(
  loader: () => Promise<T>,
  name: K,
) => lazy(() => loader().then((m) => ({ default: m[name] })));

const Company = lazy(() => import('./Company'));
const Login = lazy(() => import('./Login'));
const Signup = lazy(() => import('./Signup'));
const Landing = lazy(() => import('./CoffeeBatch/Landing'));
const Cupping = lazy(() => import('./Cupping'));
const Certification = lazy(() => import('./Certification'));
const CoffeeBatchId = lazy(() => import('./CoffeeBatch/CoffeBatchID'));
const NewBatchId = lazy(() => import('./Cafepsa/NewBatchId'));
const PrivacyPolicy = lazy(() => import('./PrivacyPolicy'));
const TermsOfService = lazy(() => import('./TermsOfService'));
const Create = named(() => import('./CoffeeBatch/Create'), 'Create');
const PublicList = named(
  () => import('./CoffeeBatch/PublicList'),
  'PublicList',
);
const NewList = named(() => import('./Farmer/NewList'), 'NewList');
const FarmsNewList = named(() => import('./Farm/NewList'), 'FarmsNewList');
const CoffeBatchNewList = named(
  () => import('./CoffeeBatch/NewList'),
  'CoffeBatchNewList',
);
const FarmsModule = named(() => import('./Cafepsa/FarmsModule'), 'FarmsModule');
const CertificationsModule = named(
  () => import('./Cafepsa/CertificationsModule'),
  'CertificationsModule',
);
const FarmersModules = named(
  () => import('./Cafepsa/FarmersModules'),
  'FarmersModules',
);
const BatchesModule = named(
  () => import('./Cafepsa/BatchesModule'),
  'BatchesModule',
);
const FarmerProfileModule = named(
  () => import('./Cafepsa/FarmerProfile'),
  'FarmerProfileModule',
);
const AdminModule = named(() => import('./Admin'), 'AdminModule');

const Home = () => {
  const { authState, authContext } = useAuthContext();
  const [state] = authState;
  const CurrentLocalhost: string | null = localStorage.getItem('host');
  const location = window.location.host;
  if (
    location.match(`${CurrentLocalhost}`) !== null &&
    state.isLoggedIn !== true
  ) {
  } else {
    if (state.isLoggedIn !== false) {
      authContext.signOut();
    } else {
    }
  }

  if (state.isLoading || state.isSigningIn) {
    return <Loading label="" className="loading-wrapper" />;
  }

  return (
    <div className="">
      <ToastContainer limit={4} />
      <AppErrorBoundary>
        <Suspense fallback={<Loading label="" className="loading-wrapper" />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route
              path="/list"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <CoffeBatchNewList />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/admin"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <AdminModule />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/create"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <Create />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/farmers"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <NewList />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/farmers-module"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <FarmersModules />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/farms-module"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <FarmsModule />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/batches-module"
              element={
                <Dashboard>
                  <BatchesModule />
                </Dashboard>
              }
            />
            <Route
              path="/certification-module"
              element={
                <Dashboard>
                  <CertificationsModule />
                </Dashboard>
              }
            />

            <Route
              path="/farms"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <FarmsNewList />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/cupping"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <Cupping />
                  </Dashboard>
                </RequiredAuth>
              }
            />
            <Route
              path="/certification"
              element={
                <RequiredAuth>
                  <Dashboard>
                    <Certification />
                  </Dashboard>
                </RequiredAuth>
              }
            />

            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/batch/:batchId" element={<CoffeeBatchId />} />
            <Route path="/newbatch/:batchId" element={<NewBatchId />} />
            <Route path="/coffeebatches" element={<PublicList />} />

            <Route
              path="/farmer/:newfarmerId"
              element={<FarmerProfileModule />}
            />
            <Route path="/company/:companyId" element={<Company />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
          </Routes>
        </Suspense>
      </AppErrorBoundary>
    </div>
  );
};

export default Home;
