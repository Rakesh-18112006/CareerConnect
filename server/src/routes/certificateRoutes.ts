import { Router } from 'express';
import {
  listCertificates,
  uploadCertificate,
  updateCertificate,
  deleteCertificate,
  downloadCertificateFile,
  certificateUploadMiddleware,
} from '../controllers/certificateController';
import { authenticateStudent } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateStudent);

router.get('/', listCertificates);
router.post('/', certificateUploadMiddleware.single('file'), uploadCertificate);
router.put('/:id', certificateUploadMiddleware.single('file'), updateCertificate);
router.delete('/:id', deleteCertificate);
router.get('/:id/file', downloadCertificateFile);

export default router;

