import { Link, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { EmptyState } from './components/States'
import { BoxIcon } from './components/Icons'
import { useI18n } from './i18n/context'
import { HubPage } from './pages/HubPage'
import { NewPackagePage } from './pages/NewPackagePage'
import { PackageSheet } from './pages/PackageSheet'
import { RoutesPage } from './pages/RoutesPage'

function NotFound() {
  const { t } = useI18n()
  return (
    <EmptyState
      icon={<BoxIcon size={30} />}
      title={t('errors.notFound')}
      text=""
      action={
        <Link to="/" className="btn-dark">
          {t('success.goToHub')}
        </Link>
      }
    />
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HubPage />}>
          <Route path="packages/:id" element={<PackageSheet />} />
        </Route>
        <Route path="/new" element={<NewPackagePage />} />
        <Route path="/routes" element={<RoutesPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
