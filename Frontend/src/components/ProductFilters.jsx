import { useProductFilters } from '../hooks/useProductFilters';

export default function ProductFilters({ values, onChange, onReset }) {
  const { form, change, reset } = useProductFilters(values);

  function submit(event) {
    event.preventDefault();
    onChange(form);
  }

  function clear() {
    onReset(reset());
  }

  return (
    <form className="card filters" onSubmit={submit}>
      <div className="filter-search">
        <label>
          <span>Buscar</span>
          <input name="search" value={form.search} onChange={change} placeholder="Producto, descripción, categoría o vendedor" />
        </label>
      </div>

      <div className="filter-grid">
        <label>
          <span>Categoría</span>
          <input name="category" value={form.category} onChange={change} placeholder="Electrónica" />
        </label>

        <label>
          <span>Estado</span>
          <select name="status" value={form.status} onChange={change}>
            <option value="">Todos</option>
            <option value="available">Disponible</option>
            <option value="reserved">Reservado</option>
            <option value="sold">Vendido</option>
          </select>
        </label>

        <label>
          <span>Vendedor</span>
          <input name="seller" value={form.seller} onChange={change} placeholder="Nombre" />
        </label>

        <label>
          <span>Precio mínimo</span>
          <input name="minPrice" type="number" min="0" step="0.01" value={form.minPrice} onChange={change} />
        </label>

        <label>
          <span>Precio máximo</span>
          <input name="maxPrice" type="number" min="0" step="0.01" value={form.maxPrice} onChange={change} />
        </label>

        <label>
          <span>Ordenar por</span>
          <select name="sortBy" value={form.sortBy} onChange={change}>
            <option value="createdAt">Más recientes</option>
            <option value="updatedAt">Última actualización</option>
            <option value="price">Precio</option>
            <option value="name">Nombre</option>
          </select>
        </label>

        <label>
          <span>Orden</span>
          <select name="order" value={form.order} onChange={change}>
            <option value="desc">Descendente</option>
            <option value="asc">Ascendente</option>
          </select>
        </label>
      </div>

      <div className="filter-actions">
        <button className="button" type="submit">Aplicar filtros</button>
        <button className="button button-ghost" type="button" onClick={clear}>Limpiar</button>
      </div>
    </form>
  );
}
