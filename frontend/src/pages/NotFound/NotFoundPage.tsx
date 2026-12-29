import { Link } from 'react-router-dom'
import EmptyState from '../../components/common/EmptyState'
import { useI18n } from '../../hooks/useI18n'

export default function NotFoundPage() {
  const { t } = useI18n()
  return (
    <EmptyState
      icon="🧭"
      title={t.notFound.title}
      text={t.notFound.text}
      action={
        <Link to="/" className="btn-primary">
          {t.common.backHome}
        </Link>
      }
    />
  )
}
