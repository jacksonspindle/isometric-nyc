import { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import OpenSeadragon from 'openseadragon';

interface ClickInfo {
  x: number;
  y: number;
  imageX: number;
  imageY: number;
}

interface IsometricMapProps {
  onMapClick?: (info: ClickInfo) => void;
}

export interface IsometricMapRef {
  panTo: (imageX: number, imageY: number) => void;
}

// Custom tile source with correct max level (tiles only go up to level 8)
const TILE_SOURCE = {
  Image: {
    xmlns: 'http://schemas.microsoft.com/deepzoom/2008',
    Url: '/tiles/tiles_files/',
    Format: 'webp',
    Overlap: '0',
    TileSize: '512',
    Size: {
      Width: '123904',
      Height: '100864',
    },
  },
  maxLevel: 8,
};

const IMAGE_WIDTH = 123904;
const IMAGE_HEIGHT = 100864;

const IsometricMap = forwardRef<IsometricMapRef, IsometricMapProps>(
  function IsometricMap({ onMapClick }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);

    // Expose panTo method to parent
    useImperativeHandle(ref, () => ({
      panTo: (imageX: number, imageY: number) => {
        if (!viewerRef.current) return;

        const viewer = viewerRef.current;

        // Convert image coordinates to viewport coordinates
        const viewportPoint = viewer.viewport.imageToViewportCoordinates(
          imageX,
          imageY
        );

        // Zoom and pan to center on the target with smooth animation
        viewer.viewport.zoomTo(45);
        viewer.viewport.panTo(viewportPoint);
      },
    }), []);

    useEffect(() => {
      if (!containerRef.current || viewerRef.current) return;

      const viewer = OpenSeadragon({
        element: containerRef.current,
        tileSources: TILE_SOURCE,
        showNavigationControl: false,
        showNavigator: true,
        navigatorPosition: 'BOTTOM_RIGHT',
        navigatorSizeRatio: 0.15,
        navigatorBackground: 'rgba(0, 0, 0, 0.3)',
        navigatorBorderColor: 'rgba(255, 255, 255, 0.1)',
        minZoomLevel: 0.3,
        maxZoomLevel: 50,
        visibilityRatio: 0.5,
        constrainDuringPan: false,
        animationTime: 3,
        blendTime: 0.1,
        springStiffness: 10,
        zoomPerClick: 1.5,
        zoomPerScroll: 1.2,
        gestureSettingsMouse: {
          clickToZoom: false,
          dblClickToZoom: true,
        },
        gestureSettingsTouch: {
          clickToZoom: false,
          dblClickToZoom: true,
        },
      });

      viewerRef.current = viewer;

      viewer.addHandler('canvas-click', (event) => {
        if (!onMapClick) return;

        const webPoint = event.position;
        const viewportPoint = viewer.viewport.pointFromPixel(webPoint);
        const imagePoint = viewer.viewport.viewportToImageCoordinates(viewportPoint);

        onMapClick({
          x: Math.round(webPoint.x),
          y: Math.round(webPoint.y),
          imageX: Math.round(imagePoint.x),
          imageY: Math.round(imagePoint.y),
        });
      });

      return () => {
        viewer.destroy();
        viewerRef.current = null;
      };
    }, [onMapClick]);

    return (
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          background: '#1a1a2e'
        }}
      />
    );
  }
);

export default IsometricMap;
