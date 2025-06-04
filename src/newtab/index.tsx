import Button from 'antd/es/button';
import { ThemeProvider } from '@src/theme';

function IndexOption() {
  return (
    <ThemeProvider>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: 16,
        }}
      >
        <h1>newtab</h1>
        <Button type="primary">newtab</Button>
      </div>
    </ThemeProvider>
  );
}

export default IndexOption;
