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
});
