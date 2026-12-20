import { uploadName } from '../../utils/privateUploads';
import { useErrorSnackbar } from '../../hooks/useErrorSnackbar';
import { useState, useRef, useCallback } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Card, IconButton, LinearProgress } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CloudUpload as CloudUploadIcon, Add as AddIcon, Close as CloseIcon } from '@mui/icons-material';
import ReactCrop, { centerCrop, makeAspectCrop, type Crop, type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { useAuth } from '../../hooks/useAuth';
import { waitForCompressedImages } from '../../utils/imageUtils';
import { useUpdateBatch } from '../batch-details/useUpdateBatch';

interface UploadLabelDialogProps {
  batchId: number;
  open: boolean;
  onClose: () => void;
}

export function UploadLabelDialog({ batchId, open, onClose }: UploadLabelDialogProps) {
  const { showError, ErrorSnackbar } = useErrorSnackbar();
  const { currentUser } = useAuth();
  const updateBatch = useUpdateBatch({ batchId, onSuccess: onClose });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setCrop(undefined);
    setCompletedCrop(undefined);
    setIsProcessing(false);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (!file.type.startsWith('image/')) return;
      setSelectedFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    const size = Math.min(width, height, 512);
    const initial = centerCrop(
      makeAspectCrop(
        { unit: 'px', width: size },
        1,
        width,
        height
      ),
      width,
      height
    );
    setCrop(initial);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (!file.type.startsWith('image/')) return;
      setSelectedFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!currentUser || !selectedFile || !imgRef.current || !completedCrop) return;
    setIsProcessing(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No canvas context');

      const image = imgRef.current;
      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      canvas.width = 1024;
      canvas.height = 1024;

      const sourceX = completedCrop.x * scaleX;
      const sourceY = completedCrop.y * scaleY;
      const sourceWidth = completedCrop.width * scaleX;
      const sourceHeight = completedCrop.height * scaleY;

      ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, 1024, 1024);

      setIsProcessing(false);
      setIsUploading(true);

      const blob: Blob = await new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/jpeg', 0.9);
      });

      const file = new File([blob], selectedFile.name.replace(/\.[^/.]+$/, '.jpg'), { type: 'image/jpeg', lastModified: Date.now() });

      const { name } = uploadName(file.type);
      const { getStorage, ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      const storageRef = ref(getStorage(), `user_uploads/${currentUser.uid}/labels/${name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      try {
        await waitForCompressedImages(downloadURL, 3, 3000);
      } catch {
        // ignore best-effort wait
      }

      updateBatch.mutate({ labelUrl: downloadURL });
    } catch {
      setIsProcessing(false);
      setIsUploading(false);
      showError('Could not upload this label. Please try again.');
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>Upload Label</DialogTitle>
      {ErrorSnackbar}
      <DialogContent>
        <Box sx={{ mt: 1 }}>
          <input ref={fileInputRef} accept="image/*" style={{ display: 'none' }} type="file" onChange={handleFileSelect} />

          {previewUrl ? (
            <Card sx={{ mb: 2 }}>
              <Box sx={{ position: 'relative', p: 2, display: 'flex', justifyContent: 'center' }}>
                <Box>
                  <ReactCrop crop={crop} onChange={(_, percent) => setCrop(percent)} onComplete={(c) => setCompletedCrop(c)} aspect={1} minWidth={200} minHeight={200}>
                    <img ref={imgRef} alt="Label" src={previewUrl} style={{ maxHeight: '360px', maxWidth: '100%' }} onLoad={onImageLoad} />
                  </ReactCrop>
                </Box>
                <IconButton onClick={() => { setSelectedFile(null); if (previewUrl) URL.revokeObjectURL(previewUrl); setPreviewUrl(null); setCrop(undefined); setCompletedCrop(undefined); }} sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(0,0,0,0.5)', color: 'white', '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' } }} size="small">
                  <CloseIcon />
                </IconButton>
              </Box>
              <Box sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">Drag to adjust crop area</Typography>
              </Box>
            </Card>
          ) : (
            <Box onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => fileInputRef.current?.click()} sx={{ border: '2px dashed', borderColor: isDragOver ? 'primary.main' : 'divider', borderRadius: 2, p: 4, textAlign: 'center', cursor: 'pointer', bgcolor: isDragOver ? alpha('#1976d2', 0.04) : 'background.paper', transition: 'all 0.2s ease-in-out', '&:hover': { borderColor: 'primary.main', bgcolor: alpha('#1976d2', 0.04) }, minHeight: 120, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <CloudUploadIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
              <Typography variant="h6" color="text.secondary">Drop your label image here</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>or click to browse</Typography>
              <Button variant="outlined" startIcon={<AddIcon />}>Select Image</Button>
            </Box>
          )}

          {/* Guidance for predictable printing and safe area */}
          <Box sx={{ mt: 2, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'background.default' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
              Tips for the best print results
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              We use a square crop so your artwork fits predictably on Avery 94100 sheets (4&Prime; × 4&Prime;).
            </Typography>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              <li>
                <Typography variant="body2" color="text.secondary">Use a 1:1 image (square). This tool enforces a square crop.</Typography>
              </li>
              <li>
                <Typography variant="body2" color="text.secondary">Keep important text/logos inside a safe area (about 90% of the square) to avoid edge trimming.</Typography>
              </li>
              <li>
                <Typography variant="body2" color="text.secondary">Recommended size: at least 1024 × 1024 px for crisp prints.</Typography>
              </li>
              <li>
                <Typography variant="body2" color="text.secondary">Avoid placing critical details near the edges.</Typography>
              </li>
            </ul>
          </Box>
        </Box>

        {(isProcessing || isUploading || updateBatch.isPending) && (
          <Box sx={{ width: '100%', mt: 2 }}>
            <LinearProgress />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={isUploading || updateBatch.isPending}>Cancel</Button>
        <Button onClick={handleUpload} variant="contained" disabled={!selectedFile || !completedCrop || isProcessing || isUploading || updateBatch.isPending}>Upload</Button>
      </DialogActions>
    </Dialog>
  );
}
