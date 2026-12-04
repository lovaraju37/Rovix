import { Construction } from 'lucide-react';
import Layout from '../components/layout/Layout';

const ComingSoon = ({ title = 'Coming soon' }) => {
  return (
    <Layout>
      <div className="bg-dark-surface border border-dark-border p-12 rounded-2xl flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 bg-dark-accent/10 rounded-full flex items-center justify-center">
          <Construction className="w-8 h-8 text-dark-accent" />
        </div>
        <h2 className="text-xl font-semibold text-dark-heading">{title}</h2>
        <p className="text-dark-text/50 max-w-sm">
          This section is on the roadmap. For now, head back to the home feed.
        </p>
      </div>
    </Layout>
  );
};

export default ComingSoon;
