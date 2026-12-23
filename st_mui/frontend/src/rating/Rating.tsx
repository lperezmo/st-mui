import {
  type FC,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { FrontendRendererArgs } from "@streamlit/component-v2-lib";
import Box from "@mui/material/Box";
import MuiRating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";
import { useSetValueId } from "../shared/setValue";

export type RatingState = {
  selected_value: number | null;
};

export type RatingData = {
  label: string;
  selectedValue: number | null;
  maxValue: number;
  precision: number;
  size: "small" | "medium" | "large";
  disabled: boolean;
  readOnly: boolean;
  clearable: boolean;
  showValue?: boolean;
};

type Props = {
  data: RatingData;
  setStateValue: FrontendRendererArgs<RatingState, RatingData>["setStateValue"];
};

export function nextRatingValue(
  current: number | null,
  candidate: number | null,
  {
    clearable,
    disabled,
    readOnly,
  }: Pick<RatingData, "clearable" | "disabled" | "readOnly">,
): number | null {
  if (disabled || readOnly) return current;
  return candidate === null && !clearable ? current : candidate;
}

export function ratingLabelText(
  ratingValue: number | null,
  maxValue: number,
): string {
  if (ratingValue === null) return "No rating";
  return `${roundedRating(ratingValue)} of ${maxValue} ${maxValue === 1 ? "star" : "stars"}`;
}

/**
 * Two decimals are enough for the finest supported precision (0.01) and keep
 * a precision such as 1/3 from printing 3.3333333333333335.
 */
function roundedRating(ratingValue: number): string {
  return String(Number(ratingValue.toFixed(2)));
}

/** Text shown beside the stars, e.g. "3.5 / 5". */
export function ratingValueText(
  ratingValue: number | null,
  maxValue: number,
): string {
  const shown = ratingValue === null ? "\u2013" : roundedRating(ratingValue);
  return `${shown} / ${maxValue}`;
}

const RatingComponent: FC<Props> = ({ data, setStateValue }) => {
  const {
    label,
    selectedValue,
    maxValue,
    precision,
    size,
    disabled,
    readOnly,
    clearable,
    showValue = false,
  } = data;
  const name = useId();
  // MUI reports the star under the pointer, or -1 when there is none.
  const [hovered, setHovered] = useState(-1);
  const [selected, setSelected] = useState<number | null>(selectedValue);
  const previousExternalRef = useRef<number | null>(selectedValue);
  const setValueId = useSetValueId();
  const previousSetValueId = useRef(setValueId);

  useEffect(() => {
    const isSet = previousSetValueId.current !== setValueId;
    previousSetValueId.current = setValueId;
    if (isSet || previousExternalRef.current !== selectedValue) {
      previousExternalRef.current = selectedValue;
      setSelected((current) =>
        current === selectedValue ? current : selectedValue,
      );
    }
  }, [selectedValue, setValueId]);

  const handleChange = useCallback(
    (_event: React.SyntheticEvent, newValue: number | null) => {
      // When a click clears the rating, MUI resets its own hover without
      // reporting it, so drop ours too or the text keeps the old hover value.
      setHovered(-1);
      const next = nextRatingValue(selected, newValue, {
        clearable,
        disabled,
        readOnly,
      });
      if (next === selected) return;
      setSelected(next);
      setStateValue("selected_value", next);
    },
    [clearable, disabled, readOnly, selected, setStateValue],
  );

  const hasLabel = label.trim() !== "";
  const previewing = hovered >= 0 && !disabled && !readOnly;

  return (
    <Box
      component="fieldset"
      sx={{ width: "100%", border: 0, m: 0, minWidth: 0, p: 0, py: 0.5 }}
    >
      {hasLabel && (
        <Typography component="legend" variant="body2" sx={{ mb: 0.5 }}>
          {label}
        </Typography>
      )}
      <Box
        sx={{ display: "flex", alignItems: "center", gap: 1 }}
        onMouseLeave={() => setHovered(-1)}
      >
        <MuiRating
          name={name}
          value={selected}
          max={maxValue}
          precision={precision}
          size={size}
          disabled={disabled}
          readOnly={readOnly}
          emptyLabelText="No rating"
          getLabelText={(ratingValue) => ratingLabelText(ratingValue, maxValue)}
          onChange={handleChange}
          onChangeActive={
            showValue ? (_event, value) => setHovered(value) : undefined
          }
        />
        {showValue && (
          // The stars already announce their value; this repeats it visually.
          <Typography
            aria-hidden
            variant="body2"
            color={disabled ? "text.disabled" : "text.secondary"}
            sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
          >
            {ratingValueText(previewing ? hovered : selected, maxValue)}
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default RatingComponent;
