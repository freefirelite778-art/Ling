import React from 'react';
import { GeneratedImage } from '../types';
import { Download, Maximize2, Trash2 } from 'lucide-react';

interface ImageCardProps {
  image: GeneratedImage;
  onPreview: (image: GeneratedImage) => void;
  onDelete?: (id: string) => void;
}

const ImageCard: React.FC<ImageCardProps> = ({ image, onPreview, onDelete }) => {
  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = image.url;
    link.download = `lumina-${image.id}-${image.resolution}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if(onDelete) {
       onDelete(image.id);
    }
  };

  return (
    <div 
      className="group relative rounded-xl overflow-hidden bg-dark-800 border border-dark-700 aspect-[4/5] hover:border-indigo-500/50 transition-all cursor-pointer shadow-lg hover:shadow-2xl hover:shadow-indigo-900/20"
      onClick={() => onPreview(image)}
    >
      <img 
        src={image.url} 
        alt={image.prompt} 
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        loading="lazy"
      />
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
        <p className="text-white text-xs lg:text-sm line-clamp-2 font-medium mb-4 text-shadow-sm">
          {image.prompt}
        </p>
        
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-white/10 text-white backdrop-blur-md border border-white/10">
            {image.resolution}
          </span>

          <div className="flex gap-2">
            <button 
              onClick={handleDownload}
              className="p-2 rounded-lg bg-white/10 hover:bg-indigo-600 text-white backdrop-blur-md transition-colors border border-white/10"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            
            {onDelete && (
                <button 
                  onClick={handleDelete}
                  className="p-2 rounded-lg bg-red-500/20 hover:bg-red-600 text-red-200 hover:text-white backdrop-blur-md transition-colors border border-red-500/20"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageCard;