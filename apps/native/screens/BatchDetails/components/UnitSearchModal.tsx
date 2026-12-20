import { GenericSearchModal } from "@/components/GenericSearchModal";
import { Unit } from "@/api/units";
import { useAppTheme } from "@/theme";
import { ListRow, RowContent, RowTitle, RowSubtitle, Chevron } from "@/components/ui/Surfaces";
import React from "react";
import { useUnits } from "../hooks/useUnits";

interface UnitSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (unit: Unit) => void;
}

export function UnitSearchModal({
  visible,
  onClose,
  onSelect,
}: UnitSearchModalProps) {
  const theme = useAppTheme();
  const { data: units = [] } = useUnits();

  return (
    <GenericSearchModal
      visible={visible}
      onClose={onClose}
      searchPlaceholder="Search units..."
      data={units}
      keyExtractor={(u) => u.id.toString()}
      filterItem={(unit, query) =>
        unit.name.toLowerCase().includes(query.toLowerCase()) ||
        unit.abbreviation.toLowerCase().includes(query.toLowerCase())
      }
      renderItem={(unit) => (
        <ListRow
          onPress={() => {
            onSelect(unit);
            onClose();
          }}
          bottomDivider
        >
          <RowContent>
            <RowTitle>{unit.name}</RowTitle>
            <RowSubtitle style={[styles.abbreviation, { color: theme.colors.muted }]}>
              {unit.abbreviation}
            </RowSubtitle>
          </RowContent>
          <Chevron color={theme.colors.muted} />
        </ListRow>
      )}
    />
  );
}

const styles = {
  abbreviation: {
    fontSize: 14,
  },
};
