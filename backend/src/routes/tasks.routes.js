import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import {
  createTaskBody,
  idParams,
  listTasksQuery,
  updateStatusBody,
} from '../validation/task.schemas.js';
import * as taskController from '../controllers/task.controller.js';

const router = Router();

router.get('/', validate({ query: listTasksQuery }), taskController.list);
router.post('/', validate({ body: createTaskBody }), taskController.create);
router.patch(
  '/:id/status',
  validate({ params: idParams, body: updateStatusBody }),
  taskController.updateStatus,
);

export default router;