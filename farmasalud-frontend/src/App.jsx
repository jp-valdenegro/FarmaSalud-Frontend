import { useState } from 'react';
import { api } from './api.js';

const clp = (n) => '$' + Number(n).toLocaleString('es-CL');
const lista = (t) => t.split(',').map((x) => x.trim()).filter(Boolean);
const MONEDA = /precio|monto|total|ticket|falta|comprado/i;

/* ---------- estado de una acción contra la API ---------- */
function useAccion() {
  const [e, set] = useState({ cargando: false, error: null, datos: null, titulo: '' });
  const ejecutar = async (titulo, fn) => {
    set({ cargando: true, error: null, datos: null, titulo });
    try {
      const d = await fn();
      set({ cargando: false, error: null, datos: d, titulo });
      return d;
    } catch (err) {
      set({ cargando: false, error: err.message, datos: null, titulo });
    }
  };
  return [e, ejecutar];
}

/* ---------- presentación de datos ---------- */
function Valor({ k, v }) {
  if (v === null || v === undefined || v === '') return <span className="nulo">—</span>;
  if (typeof v === 'boolean') return v ? 'Sí' : 'No';
  if (typeof v === 'number') return MONEDA.test(k || '') ? clp(v) : v.toLocaleString('es-CL');
  if (Array.isArray(v)) {
    if (v.length && typeof v[0] === 'object') return <Tabla filas={v} />;
    return v.length ? v.join(', ') : <span className="nulo">ninguno</span>;
  }
  if (typeof v === 'object') return <Ficha datos={v} />;
  return String(v);
}
function Ficha({ datos }) {
  return (
    <dl className="ficha">
      {Object.entries(datos).map(([k, v]) => (
        <div key={k}><dt>{k.replace(/_/g, ' ')}</dt><dd><Valor k={k} v={v} /></dd></div>
      ))}
    </dl>
  );
}
function Tabla({ filas }) {
  if (!filas.length) return <p className="vacio">Sin resultados para esta consulta.</p>;
  const cols = [...new Set(filas.flatMap((f) => Object.keys(f)))];
  return (
    <div className="scroll">
      <table>
        <thead><tr>{cols.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}</tr></thead>
        <tbody>{filas.map((f, i) => (
          <tr key={i}>{cols.map((c) => <td key={c}><Valor k={c} v={f[c]} /></td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
function Resultado({ estado, vacio, vista }) {
  const { cargando, error, datos, titulo } = estado;
  if (cargando) return <p className="estado">Procesando…</p>;
  if (error) return <div className="error" role="alert"><strong>{titulo}: no se pudo completar.</strong><br />{error}</div>;
  if (datos === null) return <p className="vacio">{vacio}</p>;
  return (
    <div className="ok">
      <h3>{titulo}</h3>
      {vista ? vista(datos) : Array.isArray(datos) ? <Tabla filas={datos} /> : typeof datos === 'object' ? (datos.detalle ? <><p>{datos.filas} filas generadas.</p><Tabla filas={datos.detalle} /></> : <Ficha datos={datos} />) : <p>{String(datos)}</p>}
    </div>
  );
}

/* ---------- controles ---------- */
function Campo({ label, ayuda, ...p }) {
  return <label className="campo"><span>{label}</span><input {...p} />{ayuda && <small>{ayuda}</small>}</label>;
}
function Check({ label, ...p }) {
  return <label className="check"><input type="checkbox" {...p} /> {label}</label>;
}
function Eliminar({ texto, onConfirmar }) {
  const [pide, setPide] = useState(false);
  if (!pide) return <button type="button" className="peligro" onClick={() => setPide(true)}>{texto}</button>;
  return (
    <span className="confirma">¿Seguro?{' '}
      <button type="button" className="peligro" onClick={() => { setPide(false); onConfirmar(); }}>Sí, eliminar</button>{' '}
      <button type="button" className="sec" onClick={() => setPide(false)}>Cancelar</button>
    </span>
  );
}
const useForm = (ini) => {
  const [f, setF] = useState(ini);
  const on = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return [f, on, setF];
};

/* ---------- pantallas ---------- */
function Clientes() {
  const [est, run] = useAccion();
  const ini = { rut: '', nombre: '', apellido: '', email: '', telefono: '', alergias: '', marketing: false };
  const [a, onA, setA] = useForm(ini);
  const [id, setId] = useState('');
  const [p, onP] = useForm({ email: '', telefono: '', alergias: '' });

  const alta = (e) => {
    e.preventDefault();
    run('Alta de cliente', () => api('POST', '/clientes', {
      rut: a.rut, nombre: a.nombre, apellido: a.apellido, email: a.email || null,
      telefono: a.telefono || null, alergias: lista(a.alergias), acepta_marketing: a.marketing,
    })).then((d) => d && setA(ini));
  };
  const guardar = (e) => {
    e.preventDefault();
    const body = {};
    if (p.email) body.email = p.email;
    if (p.telefono) body.telefono = p.telefono;
    if (p.alergias) body.alergias = lista(p.alergias);
    run('Perfil actualizado', () => api('PUT', `/clientes/${id}/perfil`, body));
  };
  return (
    <div className="pantalla">
      <div className="formularios">
        <section>
          <h2>Registrar cliente</h2>
          <form onSubmit={alta}>
            <Campo label="RUT" ayuda="Con puntos y guion: 17.654.321-3" value={a.rut} onChange={onA('rut')} required />
            <div className="fila"><Campo label="Nombre" value={a.nombre} onChange={onA('nombre')} required />
              <Campo label="Apellido" value={a.apellido} onChange={onA('apellido')} required /></div>
            <div className="fila"><Campo label="Correo" type="email" value={a.email} onChange={onA('email')} />
              <Campo label="Teléfono" value={a.telefono} onChange={onA('telefono')} /></div>
            <Campo label="Alergias" ayuda="Separadas por coma" value={a.alergias} onChange={onA('alergias')} />
            <Check label="Acepta recibir promociones" checked={a.marketing} onChange={onA('marketing')} />
            <button type="submit">Registrar cliente</button>
          </form>
        </section>
        <section>
          <h2>Ficha y perfil</h2>
          <Campo label="Número de cliente" type="number" min="1" value={id} onChange={(e) => setId(e.target.value)} />
          <div className="acciones">
            <button type="button" disabled={!id} onClick={() => run('Ficha del cliente', () => api('GET', `/clientes/${id}`))}>Ver ficha</button>
            <Eliminar texto="Eliminar perfil" onConfirmar={() => id && run('Perfil eliminado', () => api('DELETE', `/clientes/${id}/perfil`))} />
          </div>
          <form onSubmit={guardar}>
            <h3>Editar perfil</h3>
            <p className="nota">Complete solo lo que cambia. Las alergias reemplazan a la lista actual.</p>
            <div className="fila"><Campo label="Correo" type="email" value={p.email} onChange={onP('email')} />
              <Campo label="Teléfono" value={p.telefono} onChange={onP('telefono')} /></div>
            <Campo label="Alergias" ayuda="Separadas por coma" value={p.alergias} onChange={onP('alergias')} />
            <button type="submit" disabled={!id}>Guardar cambios</button>
          </form>
        </section>
      </div>
      <aside><Resultado estado={est} vacio="Registre un cliente o ingrese un número para ver su ficha." /></aside>
    </div>
  );
}

function Productos() {
  const [est, run] = useAccion();
  const ini = { nombre: '', precio: '', stock: '', cat: '', activo: '', lab: '', receta: false, etiquetas: '' };
  const [a, onA, setA] = useForm(ini);
  const [id, setId] = useState('');
  const [precio, setPrecio] = useState('');

  const alta = (e) => {
    e.preventDefault();
    run('Alta de producto', () => api('POST', '/productos', {
      nombre: a.nombre, precio: Number(a.precio), stock: Number(a.stock),
      categoria_terapeutica: a.cat || null, principio_activo: a.activo || null, laboratorio: a.lab || null,
      requiere_receta: a.receta, etiquetas: lista(a.etiquetas),
    })).then((d) => d && setA(ini));
  };
  return (
    <div className="pantalla">
      <div className="formularios">
        <section>
          <h2>Registrar producto</h2>
          <form onSubmit={alta}>
            <Campo label="Nombre" value={a.nombre} onChange={onA('nombre')} required />
            <div className="fila"><Campo label="Precio (CLP)" type="number" min="1" value={a.precio} onChange={onA('precio')} required />
              <Campo label="Stock" type="number" min="0" value={a.stock} onChange={onA('stock')} required /></div>
            <div className="fila"><Campo label="Categoría terapéutica" value={a.cat} onChange={onA('cat')} />
              <Campo label="Principio activo" value={a.activo} onChange={onA('activo')} /></div>
            <Campo label="Laboratorio" value={a.lab} onChange={onA('lab')} />
            <Campo label="Etiquetas" ayuda="Separadas por coma" value={a.etiquetas} onChange={onA('etiquetas')} />
            <Check label="Requiere receta" checked={a.receta} onChange={onA('receta')} />
            <button type="submit">Registrar producto</button>
          </form>
        </section>
        <section>
          <h2>Ficha y precio</h2>
          <Campo label="Número de producto" type="number" min="1" value={id} onChange={(e) => setId(e.target.value)} />
          <div className="acciones">
            <button type="button" disabled={!id} onClick={() => run('Ficha del producto', () => api('GET', `/productos/${id}`))}>Ver ficha</button>
            <Eliminar texto="Eliminar ficha" onConfirmar={() => id && run('Ficha eliminada', () => api('DELETE', `/productos/${id}/ficha`))} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); run('Precio actualizado', () => api('PUT', `/productos/${id}/precio`, { precio: Number(precio) })); }}>
            <h3>Cambiar precio</h3>
            <Campo label="Nuevo precio (CLP)" type="number" min="1" value={precio} onChange={(e) => setPrecio(e.target.value)} required />
            <button type="submit" disabled={!id}>Cambiar precio</button>
          </form>
        </section>
      </div>
      <aside><Resultado estado={est} vacio="Registre un producto o ingrese un número para ver su ficha." /></aside>
    </div>
  );
}

function Venta() {
  const [est, run] = useAccion();
  const [cli, setCli] = useState('');
  const [lineas, setLineas] = useState([{ p: '', c: '1' }]);
  const set = (i, k, v) => setLineas(lineas.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  const enviar = (e) => {
    e.preventDefault();
    run('Venta registrada', () => api('POST', '/ventas', {
      id_cliente: Number(cli), items: lineas.map((l) => ({ id_producto: Number(l.p), cantidad: Number(l.c) })),
    })).then((d) => d && setLineas([{ p: '', c: '1' }]));
  };
  return (
    <div className="pantalla">
      <div className="formularios">
        <section>
          <h2>Nueva venta</h2>
          <form onSubmit={enviar}>
            <Campo label="Número de cliente" type="number" min="1" value={cli} onChange={(e) => setCli(e.target.value)} required />
            <h3>Productos</h3>
            {lineas.map((l, i) => (
              <div className="fila linea" key={i}>
                <Campo label="Producto" type="number" min="1" value={l.p} onChange={(e) => set(i, 'p', e.target.value)} required />
                <Campo label="Cantidad" type="number" min="1" value={l.c} onChange={(e) => set(i, 'c', e.target.value)} required />
                <button type="button" className="sec" disabled={lineas.length === 1} onClick={() => setLineas(lineas.filter((_, j) => j !== i))}>Quitar</button>
              </div>
            ))}
            <div className="acciones">
              <button type="button" className="sec" onClick={() => setLineas([...lineas, { p: '', c: '1' }])}>Agregar producto</button>
              <button type="submit">Registrar venta</button>
            </div>
            <p className="nota">Si una línea falla (por ejemplo, stock insuficiente), no se registra ninguna.</p>
          </form>
        </section>
      </div>
      <aside><Resultado estado={est} vacio="Aquí verá el resultado de la venta: monto, descuento y líneas." /></aside>
    </div>
  );
}

function ReporteCliente({ d }) {
  const total = Number(d.total_comprado) || 0, falta = Number(d.falta_para_subir) || 0;
  const sube = d.siguiente_categoria && falta > 0;
  const pct = sube ? Math.round((total / (total + falta)) * 100) : 100;
  const ult = [...(d.ultimas_compras || [])].reverse(), max = Math.max(1, ...ult);
  return (
    <>
      <p className="nombre">{d.nombre_completo} <span className="cat">{d.categoria || 'Sin categoría'}</span></p>
      <p className="nota">RUT {d.rut} · descuento {Math.round((d.descuento_pct || 0) * 100)} %</p>
      <div className="regla" role="img" aria-label={`Avance hacia la siguiente categoría: ${pct}%`}>
        <div className="regla-llena" style={{ width: pct + '%' }} />
      </div>
      <p>{sube ? `Faltan ${clp(falta)} para llegar a ${d.siguiente_categoria}.` : 'Está en la categoría más alta o no tiene una siguiente.'}</p>
      <Ficha datos={{ cant_compras: d.cant_compras, total_comprado: d.total_comprado, ticket_promedio: d.ticket_promedio, ultima_compra: d.ultima_compra ? String(d.ultima_compra).slice(0, 10) : null, tendencia: d.tendencia }} />
      {ult.length > 0 && (
        <div className="barras" aria-label="Últimas compras, de la más antigua a la más reciente">
          {ult.map((m, i) => <div key={i} className="barra"><div style={{ height: Math.max(6, (m / max) * 70) }} /><span>{clp(m)}</span></div>)}
        </div>
      )}
    </>
  );
}

function Reportes() {
  const [est, run] = useAccion();
  const [cli, setCli] = useState('');
  const [f, onF] = useForm({ desde: '2024-01-01', hasta: '2024-12-31', cat: '' });
  const [vista, setVista] = useState(null);
  const go = (v, titulo, fn) => { setVista(v); run(titulo, fn); };
  const q = { id_categoria: f.cat };
  return (
    <div className="pantalla">
      <div className="formularios">
        <section>
          <h2>Ventas por producto</h2>
          <button type="button" onClick={() => go(null, 'Ventas por producto', () => api('GET', '/reportes/ventas-por-producto'))}>Generar reporte</button>
        </section>
        <section>
          <h2>Resumen de un cliente</h2>
          <Campo label="Número de cliente" type="number" min="1" value={cli} onChange={(e) => setCli(e.target.value)} />
          <button type="button" disabled={!cli} onClick={() => go('cliente', 'Resumen del cliente', () => api('GET', `/reportes/cliente/${cli}`))}>Ver resumen</button>
        </section>
        <section>
          <h2>Fidelización por período</h2>
          <div className="fila"><Campo label="Desde" type="date" value={f.desde} onChange={onF('desde')} />
            <Campo label="Hasta" type="date" value={f.hasta} onChange={onF('hasta')} /></div>
          <label className="campo"><span>Categoría</span>
            <select value={f.cat} onChange={onF('cat')}>
              <option value="">Todas</option><option value="0">Sin categoría</option><option value="1">Bronce</option>
              <option value="2">Plata</option><option value="3">Oro</option><option value="4">Platinium</option>
            </select></label>
          <div className="acciones">
            <button type="button" onClick={() => go(null, 'Reporte de fidelización', () => api('POST', '/reportes/fidelizacion', null, { desde: f.desde, hasta: f.hasta, ...q }))}>Generar reporte</button>
            <button type="button" className="sec" onClick={() => go(null, 'Corte guardado', () => api('GET', '/reportes/fidelizacion', null, { fecha_corte: f.hasta, ...q }))}>Ver corte guardado</button>
          </div>
          <p className="nota">Generar guarda el corte en la fecha «Hasta». Ver corte guardado lo lee sin recalcular.</p>
        </section>
      </div>
      <aside><Resultado estado={est} vacio="Elija un reporte para verlo aquí." vista={vista === 'cliente' ? (d) => <ReporteCliente d={d} /> : undefined} /></aside>
    </div>
  );
}

const PANTALLAS = [['Clientes', Clientes], ['Productos', Productos], ['Nueva venta', Venta], ['Reportes', Reportes]];

export default function App() {
  const [i, setI] = useState(0);
  const Pantalla = PANTALLAS[i][1];
  return (
    <div className="app">
      <nav>
        <div className="marca">FarmaSalud</div>
        {PANTALLAS.map(([n], j) => (
          <button key={n} className={j === i ? 'activo' : ''} aria-current={j === i ? 'page' : undefined} onClick={() => setI(j)}>{n}</button>
        ))}
      </nav>
      <main><Pantalla key={i} /></main>
    </div>
  );
}
