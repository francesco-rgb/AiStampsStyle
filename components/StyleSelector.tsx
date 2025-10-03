
import React from 'react';
import type { StampStyle } from '../types';

interface StyleSelectorProps {
  styles: StampStyle[];
  selectedStyle: StampStyle;
  onSelectStyle: (style: StampStyle) => void;
  isDisabled: boolean;
}

export const StyleSelector: React.FC<StyleSelectorProps> = ({ styles, selectedStyle, onSelectStyle, isDisabled }) => {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-4 gap-4 ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
      {styles.map((style) => (
        <button
          key={style.id}
          onClick={() => onSelectStyle(style)}
          disabled={isDisabled}
          className={`relative aspect-square flex flex-col items-center justify-end p-2 rounded-lg overflow-hidden text-white text-center focus:outline-none transition-all duration-200 ${
            selectedStyle.id === style.id ? 'ring-4 ring-indigo-400' : 'ring-2 ring-gray-600 hover:ring-indigo-500'
          }`}
        >
          <img 
            src={style.thumbnailUrl} 
            alt={style.name} 
            className="absolute inset-0 w-full h-full object-cover" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
          <span className="relative z-10 text-xs sm:text-sm font-semibold tracking-wide">{style.name}</span>
        </button>
      ))}
    </div>
  );
};
