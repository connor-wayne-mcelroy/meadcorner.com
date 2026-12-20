import React, { useState, useRef, useCallback } from 'react';
import ReactCrop, {
  centerCrop,
  makeAspectCrop,
  type Crop,
  type PixelCrop,
} from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon, Crop as CropIcon } from '@mui/icons-material';

interface ImageCropDialogProps {
  open: boolean;
  onClose: () => void;
  onCrop: (croppedFile: File) => void;
  imageFile: File;
  cropSize?: number;
}

export const ImageCropDialog: React.FC<ImageCropDialogProps> = ({
  open,
  onClose,
  onCrop,
  imageFile,
  cropSize = 512,
}) => {
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const [isProcessing, setIsProcessing] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>('');
  const imgRef = useRef<HTMLImageElement>(null);

  // Create image URL when dialog opens
  React.useEffect(() => {
    if (open && imageFile) {
      const url = URL.createObjectURL(imageFile);
      setImageUrl(url);
      
      // Initialize crop to center square
      const initCrop = centerCrop(
        makeAspectCrop(
          {
            unit: 'px',
            width: cropSize,
          },
          1, // 1:1 aspect ratio for square
          0,
          0
        ),
        cropSize,
        cropSize
      );
      setCrop(initCrop);
    }

    return () => {
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [open, imageFile, cropSize]);

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget;
    
    // Calculate the crop size based on the smaller dimension
    const size = Math.min(width, height, cropSize);
    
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
  }, [cropSize]);

  const handleCrop = async () => {
    if (!completedCrop || !imgRef.current) return;

    setIsProcessing(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) throw new Error('Could not get canvas context');

      const image = imgRef.current;
      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      // Set canvas size to desired crop size
      canvas.width = cropSize;
      canvas.height = cropSize;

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
        cropSize,
        cropSize
      );

      // Convert to blob and create file
      canvas.toBlob((blob) => {
        if (!blob) throw new Error('Failed to create blob');
        
        const croppedFile = new File([blob], imageFile.name.replace(/\.[^/.]+$/, '.jpg'), {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        
        onCrop(croppedFile);
        setIsProcessing(false);
      }, 'image/jpeg', 0.9);
      
    } catch (error) {
      console.error('Error cropping image:', error);
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
       <DialogTitle>
         <Box display="flex" alignItems="center" justifyContent="space-between">
           <Typography variant="h6">Crop Image to Square</Typography>
           <IconButton onClick={onClose} size="small" disabled={isProcessing}>
             <CloseIcon />
           </IconButton>
         </Box>
       </DialogTitle>
      
      <DialogContent>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          {imageUrl && (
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
                src={imageUrl}
                style={{ maxHeight: '400px', maxWidth: '100%' }}
                onLoad={onImageLoad}
              />
            </ReactCrop>
          )}
        </Box>
        
      </DialogContent>
      
      <DialogActions>
        <Button onClick={onClose} disabled={isProcessing}>
          Cancel
        </Button>
        <Button
          onClick={handleCrop}
          variant="contained"
          startIcon={isProcessing ? <CircularProgress size={16} /> : <CropIcon />}
          disabled={!completedCrop || isProcessing}
        >
          {isProcessing ? 'Processing...' : 'Crop Image'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
