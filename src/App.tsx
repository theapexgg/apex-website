import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Shell } from './components/Shell'
import Home from './pages/Home'

const Vote = lazy(() => import('./pages/Vote'))
const Rules = lazy(() => import('./pages/Rules'))
const Store = lazy(() => import('./pages/Store'))
const News = lazy(() => import('./pages/News'))
const NewsPostPage = lazy(() => import('./pages/NewsPost'))
const LeaderboardsPage = lazy(() => import('./pages/Leaderboards'))
const Players = lazy(() => import('./pages/Players'))
const PlayerProfilePage = lazy(() => import('./pages/PlayerProfile'))
const TeamProfilePage = lazy(() => import('./pages/TeamProfile'))
const MapInfo = lazy(() => import('./pages/MapInfo'))
const Payouts = lazy(() => import('./pages/Payouts'))
const Staff = lazy(() => import('./pages/Staff'))
const Legal = lazy(() => import('./pages/Legal'))
const Lab = lazy(() => import('./pages/Lab'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Account = lazy(() => import('./pages/Account'))
const DiscordCallback = lazy(() => import('./pages/DiscordCallback'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Home />} />
        <Route
          path="*"
          element={
            <Suspense fallback={<div className="page-fallback" aria-hidden="true" />}>
              <Routes>
                <Route path="vote" element={<Vote />} />
                <Route path="rules" element={<Rules />} />
                <Route path="store" element={<Store />} />
                <Route path="news" element={<News />} />
                <Route path="news/:slug" element={<NewsPostPage />} />
                <Route path="leaderboards" element={<LeaderboardsPage />} />
                <Route path="players" element={<Players />} />
                <Route path="players/:name" element={<PlayerProfilePage />} />
                <Route path="teams/:tag" element={<TeamProfilePage />} />
                <Route path="map" element={<MapInfo />} />
                <Route path="payouts" element={<Payouts />} />
                <Route path="staff" element={<Staff />} />
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route path="account" element={<Account />} />
                <Route path="auth/discord/callback" element={<DiscordCallback />} />
                <Route path="legal/terms" element={<Legal kind="terms" />} />
                <Route path="legal/privacy" element={<Legal kind="privacy" />} />
                <Route path="lab" element={<Lab />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          }
        />
      </Route>
    </Routes>
  )
}
