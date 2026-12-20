import { useState, useRef, useCallback } from 'react';
import { useErrorSnackbar } from '../../../../../hooks/useErrorSnackbar';
import {
  Box,
  Button,
  TextField,
  LinearProgress,
  Paper,
  Typography,
  alpha,
  Card,
  CardMedia,
  IconButton,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import { 
  CloudUpload as CloudUploadIcon, 
  Add as AddIcon, 
  Close as CloseIcon
} from '@mui/icons-material';
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop,
} from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import dayjs from 'dayjs';
import { useUploadPhoto } from './useUploadPhoto';
import { uploadErrorMessage } from '../../../../../utils/prepareUpload';

interface BatchPhotoUploadProps {
  batchId: number;
  onUploadComplete?: () => void;
}

export const BatchPhotoUpload = ({ batchId, onUploadComplete }: BatchPhotoUploadProps) => {
  const [caption, setCaption] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [croppedFile, setCroppedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<dayjs.Dayjs>(dayjs());
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const uploadPhotoMutation = useUploadPhoto({
    batchId,
    onSuccess: () => {
      setCaption('');
      setSelectedFile(null);
      setCroppedFile(null);
      setCrop(undefined);
      setCompletedCrop(undefined);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSelectedDate(dayjs());
      
      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      onUploadComplete?.();
    },
    onError: (error) => {
      showError(uploadErrorMessage(error, 'Failed to upload photo. Please try again.'));
    }
  });
  const { showError, ErrorSnackbar } = useErrorSnackbar();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      setSelectedFile(file);
      setCroppedFile(null);
      setCrop(undefined);
      setCompletedCrop(undefined);
      
      // Create preview URL
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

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
      if (file.type.startsWith('image/')) {
        setSelectedFile(file);
        setCroppedFile(null);
        setCrop(undefined);
        setCompletedCrop(undefined);
        
        // Create preview URL
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        showError('Please select an image file.');
      }
    }
  };

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    
    // Calculate the crop size based on the smaller dimension
    const size = Math.min(width, height, 512);
    
    const crop = centerCrop(
      makeAspectCrop(
        {
          unit: 'px',
          width: size,
        },
        1, // 1:1 aspect ratio
        width,
        height
      ),
      width,
      height
    );
    
    setCrop(crop);
  }, []);


  const handleRemoveImage = () => {
    setSelectedFile(null);
    setCroppedFile(null);
    setCrop(undefined);
    setCompletedCrop(undefined);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    
    // Reset the file input so the same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    // If we already have a cropped file, use it
    if (croppedFile) {
      uploadPhotoMutation.mutate({
        file: croppedFile,
        caption: caption,
        date: selectedDate.toISOString(),
      });
      return;
    }

    // Otherwise, crop the current image and then upload
    if (!completedCrop || !imgRef.current || !selectedFile) return;

    setIsProcessing(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) throw new Error('Could not get canvas context');

      const image = imgRef.current;
      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      // Set canvas size to desired crop size
      canvas.width = 512;
      canvas.height = 512;

      // Calculate source coordinates
      const sourceX = completedCrop.x * scaleX;
      const sourceY = completedCrop.y * scaleY;
      const sourceWidth = completedCrop.width * scaleX;
      const sourceHeight = completedCrop.height * scaleY;

      // Draw the cropped image
      ctx.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        512,
        512
      );

      // Convert to blob and create file
      canvas.toBlob((blob) => {
        if (!blob) throw new Error('Failed to create blob');
        
        const croppedFile = new File([blob], selectedFile.name.replace(/\.[^/.]+$/, '.jpg'), {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        
        // Upload the cropped file
        uploadPhotoMutation.mutate({
          file: croppedFile,
          caption: caption,
          date: selectedDate.toISOString(),
        });
        
        setIsProcessing(false);
      }, 'image/jpeg', 0.9);
      
    } catch {
      showError('Could not crop this photo. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Upload Photo
      </Typography>

      {/* Image Preview and Upload Area */}
      <Box sx={{ mb: 3 }}>
        <input
          ref={fileInputRef}
          accept="image/*"
          style={{ display: 'none' }}
          type="file"
          onChange={handleFileSelect}
          disabled={uploadPhotoMutation.isPending}
        />

        {previewUrl ? (
          // Image Crop Interface
          <Card sx={{ mb: 2 }}>
            <Box sx={{ position: 'relative' }}>
              {croppedFile ? (
                // Show cropped result
                <CardMedia
                  component="img"
                  image={previewUrl}
                  alt="Cropped image preview"
                  sx={{
                    width: 300,
                    height: 300,
                    objectFit: 'cover',
                    margin: '0 auto',
                  }}
                />
              ) : (
                // Show crop interface
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 2 }}>
                  <ReactCrop
                    crop={crop}
                    onChange={(_, percentCrop) => setCrop(percentCrop)}
                    onComplete={(c) => setCompletedCrop(c)}
                    aspect={1} // 1:1 aspect ratio for square
                    minWidth={100}
                    minHeight={100}
                  >
                    <img
                      ref={imgRef}
                      alt="Crop me"
                      src={previewUrl}
                      style={{ maxHeight: '300px', maxWidth: '100%' }}
                      onLoad={onImageLoad}
                    />
                  </ReactCrop>
                </Box>
              )}
              
              <IconButton
                onClick={handleRemoveImage}
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  bgcolor: 'rgba(0, 0, 0, 0.5)',
                  color: 'white',
                  '&:hover': {
                    bgcolor: 'rgba(0, 0, 0, 0.7)',
                  },
                }}
                size="small"
              >
                <CloseIcon />
              </IconButton>
            </Box>
            
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                {croppedFile ? 'Cropped to square' : 'Drag to adjust crop area'}
              </Typography>
            </Box>
          </Card>
        ) : (
          // Drag and Drop Area
          <Box
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            sx={{
              border: '2px dashed',
              borderColor: isDragOver ? 'primary.main' : 'divider',
              borderRadius: 2,
              p: 4,
              textAlign: 'center',
              cursor: 'pointer',
              bgcolor: isDragOver ? alpha('#1976d2', 0.04) : 'background.paper',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                borderColor: 'primary.main',
                bgcolor: alpha('#1976d2', 0.04),
              },
              minHeight: 120,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <CloudUploadIcon sx={{ fontSize: 48, color: 'text.secondary' }} />
            <Typography variant="h6" color="text.secondary">
              Drop your photo here
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              or click to browse
            </Typography>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              disabled={uploadPhotoMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              Select Photo
            </Button>
          </Box>
        )}
      </Box>

      {/* Form Fields */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
        <DatePicker
          label="Date"
          value={selectedDate}
          onChange={(date) => setSelectedDate(date || dayjs())}
        />
        <TextField
          fullWidth
          label="Caption (optional)"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 10000 } }}
          disabled={uploadPhotoMutation.isPending}
        />
      </Box>

      {uploadPhotoMutation.isPending && (
        <Box sx={{ width: '100%', mb: 2 }}>
          <LinearProgress />
        </Box>
      )}

      <Button
        variant="contained"
        onClick={handleUpload}
        disabled={!selectedFile || (!croppedFile && !completedCrop) || uploadPhotoMutation.isPending || isProcessing}
        fullWidth
      >
        {isProcessing ? 'Processing...' : uploadPhotoMutation.isPending ? 'Uploading...' : 'Upload Photo'}
      </Button>
      {ErrorSnackbar}
      
    </Paper>
  );
};
