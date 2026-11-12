import { useEffect, useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage';
import { Link } from 'react-router-dom';
import Skeleton from '../../components/Skeleton';
import { useVariants } from '../../hooks/useVariants';
import VariantCard from '../../features/variants/components/cards/VariantCard';
import { ROUTES } from '../../routes/paths';

export default function AdminDashboard() {
  const {
    items,
    deletedItems,
    loading,
    error,
    loadDashboard,
    softDelete,
    restore,
    setActive,
    changeStatus: updateVariantStatus
  } = useVariants();
  const [showDeleted, setShowDeleted] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    loadDashboard().catch(() => { });
  }, [loadDashboard]);
  async function remove(item) {
    if (!window.confirm('¿Mover este registro a la papelera?')) return;
    setBusyId(item._id);
    setFeedback('');
    try {
      await softDelete(item._id);
      setFeedback('Registro movido a la papelera.');
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo eliminar el registro.'}`);
    } finally {
      setBusyId('');
    }
  }
  async function recover(item) {
    if (!window.confirm('¿Restaurar este registro?')) return;
    setBusyId(item._id);
    setFeedback('');
    try {
      await restore(item._id);
      setFeedback('Registro restaurado.');
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo restaurar el registro.'}`);
    } finally {
      setBusyId('');
    }
  }
  async function toggle(item, nextValue) {
    setBusyId(item._id);
    setFeedback('');
    try {
      await setActive(item._id, nextValue);
      setFeedback(`Registro ${nextValue ? 'activado' : 'desactivado'}.`);
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo cambiar la actividad.'}`);
    } finally {
      setBusyId('');
    }
  }
  async function changeStatus(item, status) {
    setBusyId(item._id);
    setFeedback('');
    try {
      await updateVariantStatus(item._id, status);
      setFeedback('Estado de la variante actualizado.');
    } catch (err) {
      setFeedback(`Error: ${err.message || 'No se pudo cambiar el estado.'}`);
    } finally {
      setBusyId('');
    }
  }

  const activeCount = items.filter((item) => item.isActive !== false).length;
  const inactiveCount = items.length - activeCount;
  const rows = showDeleted ? deletedItems : items;
  return <section className="admin-dashboard page-enter">
    <header className="admin-page-header">
      <div>
        <p className="eyebrow">ADMINISTRACIÓN</p>
        <h1>Variantes</h1>
        <p className="muted">Gestiona SKU, precio, stock y estado de cada variante.</p>
      </div>
      <div className="entity-header-actions">
        <button
          className="button button-ghost"
          type="button"
          onClick={() => loadDashboard().catch(() => { })}
          disabled={loading}>Actualizar</button>
        <Link
          className="button admin-primary-button"
          to={ROUTES.variantNew}>＋ Nueva variante</Link>
      </div>
    </header>

    <div className="admin-stats-grid">
      <article className="admin-stat-card">
        <span className="admin-stat-icon admin-stat-icon-teal">▦</span>
        <div>
          <p>Total</p>
          <strong>{items.length + deletedItems.length}</strong>
          <small>Registros guardados</small>
        </div>
      </article>

      <article className="admin-stat-card">
        <span className="admin-stat-icon admin-stat-icon-green">✓</span>
        <div>
          <p>Activos</p>
          <strong>{activeCount}</strong>
          <small>No eliminados</small>
        </div>
      </article>

      <article className="admin-stat-card">
        <span className="admin-stat-icon admin-stat-icon-amber">Ⅱ</span>
        <div>
          <p>Inactivos</p>
          <strong>{inactiveCount}</strong>
          <small>No eliminados</small>
        </div>
      </article>

      <article className="admin-stat-card admin-stat-deleted">
        <span className="admin-stat-icon admin-stat-icon-red">⌫</span>
        <div>
          <p>Papelera</p>
          <strong>{deletedItems.length}</strong>
          <small>Eliminados lógicamente</small>
        </div>
      </article>
    </div>

    {feedback && <div
      className={`admin-feedback ${feedback.startsWith('Error:') ? 'admin-feedback-error' : 'admin-feedback-success'}`}
      role="status">
      <span>✓</span>
      <p>{feedback}</p>
      <button
        type="button"
        onClick={() => setFeedback('')}>×</button>
    </div>}

    <ErrorMessage message={error} />

    <div className="entity-list-toolbar">
      <div className="entity-list-tabs">
        <button
          type="button"
          className={!showDeleted ? 'active' : ''}
          onClick={() => setShowDeleted(false)}>Registros <span>{items.length}</span></button>
        <button
          type="button"
          className={showDeleted ? 'active' : ''}
          onClick={() => setShowDeleted(true)}>Papelera <span>{deletedItems.length}</span></button>
      </div>
      <Link
        className="button button-ghost"
        to={ROUTES.variantList}>Ver listado completo</Link>
    </div>

    {loading ?
      <Skeleton
        variant="card"
        count={3} /> :
      rows.length === 0 ? <div className="admin-empty card">
        <h2>
          {showDeleted ? 'La papelera está vacía' : 'No hay variantes'}
        </h2>
        <p>
          {showDeleted ? 'Los registros eliminados aparecerán aquí.' : 'Todavía no hay registros para gestionar.'}
        </p>
        {!showDeleted && <Link
          className="button"
          to={ROUTES.variantNew}>Crear variante</Link>}
      </div> : <div className="admin-entity-grid">
        {rows.map((item) => <VariantCard
          key={item._id}
          item={item}
          busyId={busyId}
          deleted={showDeleted}
          editPath={!showDeleted ? ROUTES.variantEdit(item._id) : undefined}
          onDelete={!showDeleted ? remove : undefined}
          onRestore={showDeleted ? recover : undefined}
          onToggleActive={!showDeleted ? toggle : undefined}
          onStatusChange={changeStatus} />)}
      </div>}
  </section>;
}
