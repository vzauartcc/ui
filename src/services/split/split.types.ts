export interface IOwnershipResponse {
  positions: {
    zau: Array<ISplitPosition>;
    zmp: Array<ISplitPosition>;
    zob: Array<ISplitPosition>;
    zid: Array<ISplitPosition>;
    zkc: Array<ISplitPosition>;
  };
  ownership: IOwnership;
}

export interface IOwnership {
  zau: {
    high: Record<string, string>;
    low: Record<string, string>;
  };
  zmp?: Record<string, string>;
  zob?: Record<string, string>;
  zid?: Record<string, string>;
  zkc?: Record<string, string>;
}

export interface ISplitPosition {
  id: string;
  name: string;
  frequency: string;
}

export interface IGeojsonResponse {
  borders: Record<string, IGeojson>;
  sectors: {
    high: IGeojson;
    low: IGeojson;
  };
  zob: {
    high: INeighborGeojson;
    low: INeighborGeojson;
  };
  zmp: {
    high: INeighborGeojson;
    low: INeighborGeojson;
  };
  zid: {
    high: INeighborGeojson;
    low: INeighborGeojson;
  };
  zkc: {
    high: INeighborGeojson;
    low: INeighborGeojson;
  };
}

interface IGeojson {
  type: string;
  features: Array<IGeojsonFeature>;
}

export interface IGeojsonFeature {
  type: string;
  properties: {
    id: number;
    name: string;
    area: string;
    special: boolean;
    level: 'high' | 'low';
    labelAnchor: Array<number>;
  };
  geometry: {
    type: string;
    coordinates: Array<Array<number>>;
  };
}

interface INeighborGeojson {
  type: string;
  features: [
    {
      type: string;
      properties: {
        id: string;
      };
      geometry: {
        type: string;
        coordinates: Array<Array<number>>;
      };
    },
  ];
}
