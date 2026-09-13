interface AvatarProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  showRing?: boolean;
}

const sizeMap = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24',
};

const dotSize = {
  sm: 'w-2.5 h-2.5 border-2',
  md: 'w-3 h-3 border-2',
  lg: 'w-4 h-4 border-2',
  xl: 'w-5 h-5 border-[3px]',
};

export function Avatar({ src, alt, size = 'md', isOnline, showRing }: AvatarProps) {
  return (
    <div className="relative shrink-0">
      <img
        src={src}
        alt={alt}
        className={`${
          sizeMap[size]
        } rounded-full object-cover ${
          showRing ? 'ring-2 ring-coral-400 ring-offset-2' : ''
        }`}
      />
      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 ${
            dotSize[size]
          } rounded-full border-white ${
            isOnline ? 'bg-teal-500' : 'bg-gray-300'
          }`}
        />
      )}
    </div>
  );
}
