import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.js';
import * as partidoService from '../services/partidoService.js';

const router = Router();

router.get('/', async (req, res) => {
  res.json(await partidoService.abiertos(req.query));
});

router.get('/:id', async (req, res) => {
  res.json(await partidoService.detalle(req.params.id));
});

router.post('/', requireAuth, async (req, res) => {
  res.status(201).json(await partidoService.publicar(req.usuario, req.body));
});

router.patch('/:id', requireAuth, async (req, res) => {
  res.json(await partidoService.editar(req.usuario, req.params.id, req.body));
});

// Baja logica: el partido queda cancelado y la reserva sigue en pie.
router.delete('/:id', requireAuth, async (req, res) => {
  res.json(await partidoService.cancelar(req.usuario, req.params.id));
});

router.post('/:id/participantes', requireAuth, async (req, res) => {
  res.status(201).json(await partidoService.sumarse(req.usuario, req.params.id));
});

router.delete('/:id/participantes', requireAuth, async (req, res) => {
  res.json(await partidoService.bajarse(req.usuario, req.params.id));
});

export default router;