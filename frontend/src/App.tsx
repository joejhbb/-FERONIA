import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/admin/Dashboard'
import Animals from './pages/admin/Animals'
import AnimalsPage from './pages/admin/animals/AnimalsPage'
import AnimalProfilePage from './pages/admin/animals/AnimalProfilePage'
import FacilitiesPage from './pages/admin/facilities/FacilitiesPage'
import FacilityDetailsPage from './pages/admin/facilities/FacilityDetailsPage'
import HealthBreedingPage from './pages/admin/healthBreeding/HealthBreedingPage'
import {
  ApprovalsPage,
  InventoryPage,
  KeeperTasksPage,
  UsersAccessPage,
} from './pages/admin/AdminModules'
import BreedingPreparation from './pages/keeper/BreedingPreparation'
import { VetDataProvider } from './context/VetDataContext'
import VetDashboard from './pages/vet/VetDashboard'
import VetAnimals from './pages/vet/VetAnimals'
import VetTreatments from './pages/vet/VetTreatments'
import VetFollowUps from './pages/vet/VetFollowUps'
import VetMedicalRecords from './pages/vet/VetMedicalRecords'

function VetPortalShell() {
  return (
    <VetDataProvider>
      <Outlet />
    </VetDataProvider>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<Dashboard />} />
        <Route path="/admin/facilities" element={<FacilitiesPage />} />
        <Route path="/admin/facilities/:facilityId" element={<FacilityDetailsPage />} />
        <Route path="/admin/animals" element={<AnimalsPage />} />
        <Route path="/admin/animals/:animalId" element={<AnimalProfilePage />} />
        <Route path="/admin/health-breeding" element={<HealthBreedingPage />} />
        <Route path="/admin/inventory" element={<InventoryPage />} />
        <Route path="/admin/users" element={<UsersAccessPage />} />
        <Route path="/admin/approvals" element={<ApprovalsPage />} />
        <Route path="/admin/keeper-tasks" element={<KeeperTasksPage />} />

        <Route path="/keeper" element={<Navigate to="/keeper/dashboard" replace />} />
        <Route path="/keeper/dashboard" element={<Dashboard />} />
        <Route path="/keeper/animals" element={<Animals />} />
        <Route path="/keeper/breeding" element={<BreedingPreparation />} />

        {/* Veterinarian Portal Routes (5 sidebar navigation pages) */}
        <Route path="/vet" element={<VetPortalShell />}>
          <Route index element={<Navigate to="/vet/dashboard" replace />} />
          <Route path="dashboard" element={<VetDashboard />} />
          <Route path="animals" element={<VetAnimals />} />
          <Route path="follow-ups" element={<VetFollowUps />} />
          <Route path="treatments" element={<VetTreatments />} />
          <Route path="records" element={<VetMedicalRecords />} />
          <Route path="medical-records" element={<VetMedicalRecords />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
