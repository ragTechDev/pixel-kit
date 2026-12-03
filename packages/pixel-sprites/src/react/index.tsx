import { useMemo } from "react";
import type { TileEdges } from "../index";
import type { ObjectParams } from "../world/objects/params";
import { animalKey, avatarKey, buildAnimal, buildAvatar, buildBuilding, buildTent, buildIcon, buildMap, buildObject, buildTile, createCache, toMapVariant, toSvgPaths, toVariant } from "../index";
import type { AnimalConfig, AvatarConfig, BuildingConfig, TentConfig, ColorName, FruitTreeOptions, HexColor, IconId, IconOptions, ObjectDamage, ObjectId, Raster, TileId, TileMap, TileColors, TileTheme, VariantOptions } from "../index";

const avatarCache = createCache<Raster>(512);
const animalCache = createCache<Raster>(256);

type ImageProps = VariantOptions & { pixelSize?: number; className?: string; title?: string };

/** Renders a raster as SVG (one path per colour). */
export function PixelImage({ raster: source, pixelSize = 4, className, title, size, bits, palette }: ImageProps & { raster: Raster }) {
    const raster = toVariant(source, { size, bits, palette });
    const paths = useMemo(() => toSvgPaths(raster), [raster]);
    return (
        <svg
            className={className}
            width={raster.width * pixelSize}
            height={raster.height * pixelSize}
            viewBox={`0 0 ${raster.width} ${raster.height}`}
            shapeRendering="crispEdges"
            style={{ display: "block", imageRendering: "pixelated" }}
            role={title ? "img" : undefined}
            aria-label={title}
            aria-hidden={title ? undefined : true}
        >
            {paths.map((p) => (
                <path key={p.fill} fill={p.fill} d={p.d} />
            ))}
        </svg>
    );
}

export type AvatarProps = AvatarConfig & ImageProps;

export function Avatar({ pixelSize, className, title, size, bits, palette, ...config }: AvatarProps) {
    const raster = avatarCache.get(avatarKey(config), () => buildAvatar(config));
    return <PixelImage raster={raster} pixelSize={pixelSize} className={className} title={title} size={size} bits={bits} palette={palette} />;
}

export type AnimalProps = AnimalConfig & ImageProps;

/** An animal, drawn from its choices (`AnimalConfig`). */
export function Animal({ pixelSize, className, title, size, bits, palette, ...config }: AnimalProps) {
    const raster = animalCache.get(animalKey(config), () => buildAnimal(config));
    return <PixelImage raster={raster} pixelSize={pixelSize} className={className} title={title} size={size} bits={bits} palette={palette} />;
}

export function Tile({ id, theme, colors, ...rest }: ImageProps & { id: TileId; theme?: TileTheme; colors?: TileColors }) {
    return <PixelImage raster={buildTile(id, theme, colors)} {...rest} />;
}

export function Icon({ id, idle, color, ...rest }: ImageProps & IconOptions & { id: IconId }) {
    return <PixelImage raster={buildIcon(id, { idle, color })} {...rest} />;
}

export function WorldObject({ id, theme, color, damage, stage, bearing, crop, count, params, ...rest }: ImageProps & { id: ObjectId; theme?: TileTheme; color?: ColorName | HexColor; damage?: ObjectDamage; params?: ObjectParams } & FruitTreeOptions) {
    return <PixelImage raster={buildObject(id, theme, color, damage, { stage, bearing, crop, count }, params)} {...rest} />;
}

/**
 * A whole map. `buildMap` memoises per map object, so keep the `map` reference stable.
 * `size` is the pixels per tile (8 or 16), not the size of the whole map.
 */
export function World({ map, theme, colors, edges, size, bits, palette, ...rest }: ImageProps & { map: TileMap; theme?: TileTheme; colors?: TileColors; edges?: TileEdges }) {
    return <PixelImage raster={toMapVariant(buildMap(map, theme, colors, { edges }), { size, bits, palette })} {...rest} />;
}

/** A building, drawn from its choices (`BuildingConfig`). It is a whole number of tiles wide and tall at 16 px per tile. */
export function Building({ pixelSize, className, title, size, bits, palette, ...config }: ImageProps & BuildingConfig) {
    return <PixelImage raster={buildBuilding(config)} pixelSize={pixelSize} className={className} title={title} size={size} bits={bits} palette={palette} />;
}

/** A tent, drawn from its choices (`TentConfig`). It is a whole number of tiles wide and tall at 16 px per tile. */
export function Tent({ pixelSize, className, title, size: variantSize, bits, palette, style, tentSize, color, damage }: ImageProps & Pick<TentConfig, "style" | "color" | "damage"> & { tentSize?: TentConfig["size"] }) {
    return <PixelImage raster={buildTent({ style, size: tentSize, color, damage })} pixelSize={pixelSize} className={className} title={title} size={variantSize} bits={bits} palette={palette} />;
}
