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
        <h1>
          Welcome to your <a href="https://www.plasmo.com">Plasmo-wgs</a>{' '}
          Extension!
        </h1>
        <Button type="primary">Fascsssing</Button>
      </div>
    </ThemeProvider>
  );
}

export default IndexOption;
