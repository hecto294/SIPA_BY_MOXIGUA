// Pruebas de regresión del defecto DEF-02: apiClient convertía FormData a JSON
// (commit 9716189) y rompía todas las subidas de archivos. Corregido en 3064d74.
// Ver docs/pruebas/registro-defectos.md.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { apiClient } from './client';

const respuestaOk = (body = { ok: true }) =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }));

describe('apiClient', () => {
  let fetchMock;

  beforeEach(() => {
    localStorage.setItem('token', 'token-de-prueba');
    fetchMock = vi.fn(() => respuestaOk());
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('envía FormData tal cual y deja que el navegador ponga el Content-Type', async () => {
    const formData = new FormData();
    formData.append('file', new Blob(['nit,razon_social']), 'empresas.csv');

    await apiClient.post('/importacion/empresas', formData);

    const [, opciones] = fetchMock.mock.calls[0];
    expect(opciones.body).toBe(formData);
    expect(opciones.headers['Content-Type']).toBeUndefined();
    expect(opciones.headers.Authorization).toBe('Bearer token-de-prueba');
  });

  it('ignora un Content-Type multipart puesto a mano cuando el cuerpo es FormData', async () => {
    const formData = new FormData();
    formData.append('archivo', new Blob(['%PDF']), 'evidencia.pdf');

    await apiClient.post('/procesos/checklist/1/evidencia', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const [, opciones] = fetchMock.mock.calls[0];
    expect(opciones.body).toBe(formData);
    expect(opciones.headers['Content-Type']).toBeUndefined();
  });

  it('sigue enviando JSON cuando el cuerpo es un objeto', async () => {
    await apiClient.put('/procesos/checklist/1', { estado: 'ENTREGADO' });

    const [, opciones] = fetchMock.mock.calls[0];
    expect(opciones.headers['Content-Type']).toBe('application/json');
    expect(opciones.body).toBe(JSON.stringify({ estado: 'ENTREGADO' }));
  });

  it('muestra el mensaje de validación de FastAPI cuando responde 422', async () => {
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(new Response(JSON.stringify({ detail: [{ msg: 'Value error, El NIT es obligatorio' }] }), { status: 422 }))
    );

    await expect(apiClient.post('/empresas', {})).rejects.toThrow('El NIT es obligatorio');
  });
  it('PATCH y PUT con FormData también conservan el cuerpo (RF-081 usa PATCH)', async () => {
    const formData = new FormData();
    formData.append('archivo', new Blob(['x']), 'a.pdf');
    await apiClient.patch('/bitacoras/1/evaluar', formData);
    await apiClient.put('/empresas/1', { telefono: '1' });
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH');
    expect(fetchMock.mock.calls[0][1].body).toBe(formData);
    expect(fetchMock.mock.calls[1][1].body).toBe(JSON.stringify({ telefono: '1' }));
  });

  it('GET arma la query string sin valores nulos y DELETE con 204 devuelve null', async () => {
    await apiClient.get('/empresas', { params: { activo: true, q: null, skip: undefined } });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/empresas\?activo=true$/);
    fetchMock.mockImplementationOnce(() => Promise.resolve(new Response(null, { status: 204 })));
    await expect(apiClient.delete('/empresas/1')).resolves.toBeNull();
  });

  it('401 con sesión activa limpia el token y redirige al login', async () => {
    localStorage.setItem('user', '{}');
    fetchMock.mockImplementationOnce(() => Promise.resolve(new Response('{}', { status: 401 })));
    const ubicacion = { pathname: '/admin', href: '/admin' };
    vi.stubGlobal('location', ubicacion);
    Object.defineProperty(window, 'location', { value: ubicacion, configurable: true, writable: true });
    await expect(apiClient.get('/auth/me')).resolves.toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(ubicacion.href).toBe('/login');
  });

  it('401 sin sesión (login fallido) lanza el mensaje del servidor', async () => {
    localStorage.clear();
    fetchMock.mockImplementationOnce(() =>
      Promise.resolve(new Response(JSON.stringify({ detail: 'Credenciales incorrectas' }), { status: 401 })));
    await expect(apiClient.post('/auth/login', {})).rejects.toThrow('Credenciales incorrectas');
  });
});
