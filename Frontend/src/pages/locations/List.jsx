import { useEffect } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useLocations } from '../../hooks/useLocations';
import LocationCard from '../../features/locations/components/cards/LocationCard';
import { ROUTES } from '../../routes/paths';

export default function LocationListPage() {
  const {
    items,
    loading,
    error,
    loadAll
  } = useLocations();
  useEffect(() => {
    loadAll().catch(() => { });
  }, [loadAll]);
  return <section>
    <div className="page-header">
      <div>
        <p className="eyebrow">UBICACIONES</p>
        <h1>Ubicaciones</h1>
        <p className="muted">Gestiona ciudades, calles y puntos de encuentro.</p>
      </div>
      <Link
        className="button"
        to={ROUTES.locationNew}>＋ Nueva ubicación</Link>
    </div>

    <ErrorMessage message={error} />

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      items.length === 0 ? <div className="empty card">
        <h2>No hay ubicaciones</h2>
        <p>Los registros aparecerán aquí cuando se creen.</p>
        <Link
          className="button"
          to={ROUTES.locationNew}>Crear ubicación</Link>
      </div> : <div className="admin-entity-grid">
        {items.map((item) => <LocationCard
          key={item._id}
          item={item}
          editPath={ROUTES.locationEdit(item._id)} />)}
      </div>}
  </section>;
}
