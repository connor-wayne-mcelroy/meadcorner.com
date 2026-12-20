import { SuspenseOutlet } from '../../components/SuspenseOutlet';
import { Box } from '@mui/material';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

export function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`batch-tabpanel-${index}`}
      aria-labelledby={`batch-tab-${index}`}
      {...other}
      style={{ display: value === index ? 'flex' : 'none', flexDirection: 'column', flexGrow: 1 }}
    >
      {value === index && (
        <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <SuspenseOutlet>{children}</SuspenseOutlet>
        </Box>
      )}
    </div>
  );
}
