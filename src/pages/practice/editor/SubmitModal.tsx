import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { projectService } from '../../../services/projectService';
import type { ExecutionResult } from '../../../types';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

interface SubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}

export const SubmitModal: React.FC<SubmitModalProps> = ({ isOpen, onClose, projectId }) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [revoked, setRevoked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setRevoked(false);
      handleSubmit();
    } else {
      setResult(null);
      setRevoked(false);
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    setLoading(true);
    setResult(null);
    setRevoked(false);

    try {
      const res = await projectService.submitProject(projectId);
      setResult(res);
    } catch (error: any) {
      const msg = error.response?.data?.message || '';
      if (msg.includes('revoked')) {
        setRevoked(true);
      } else {
        toast.error('Failed to submit project');
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  const allPassed = !!(result && result.passedTests === result.totalTests && result.totalTests > 0);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Submitting Assessment">
      <div className="p-4">
        {revoked ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <XCircle size={64} className="text-red-500 mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">Access Revoked</h3>
            <p className="text-gray-600 mb-6 text-lg">Contact admin ur access is revoked.</p>
            <Button onClick={onClose} className="w-full max-w-xs">Close</Button>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 size={48} className="animate-spin text-orange-500 mb-4" />
            <h3 className="text-lg font-medium">Running Tests...</h3>
            <p className="text-gray-500 text-sm mt-2">This may take a minute depending on the test suite.</p>
          </div>
        ) : result ? (
          <div>
            <div className={`p-4 rounded-lg mb-6 flex items-center justify-between ${allPassed ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              <div>
                <h3 className={`text-lg font-bold ${allPassed ? 'text-green-800' : 'text-red-800'}`}>
                  {allPassed ? 'All Tests Passed! 🎉' : 'Some Tests Failed'}
                </h3>
                <p className={`text-sm ${allPassed ? 'text-green-600' : 'text-red-600'}`}>
                  {result.passedTests} / {result.totalTests} tests passed
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-600">Execution Time</p>
                <p className="text-lg font-mono text-gray-800">{result.executionTimeMs}ms</p>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="p-3 font-semibold text-gray-600 border-b border-gray-200">Status</th>
                    <th className="p-3 font-semibold text-gray-600 border-b border-gray-200">Test Case</th>
                    <th className="p-3 font-semibold text-gray-600 border-b border-gray-200 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {result.results.map((test) => (
                    <tr key={test.testId} className={test.passed ? '' : 'bg-red-50/50'}>
                      <td className="p-3">
                        {test.passed ? (
                          <CheckCircle className="text-green-500" size={18} />
                        ) : (
                          <XCircle className="text-red-500" size={18} />
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-medium text-gray-900">{test.testName}</div>
                        {!test.passed && (
                          <div className="text-sm text-red-600 mt-1 font-mono bg-red-100/50 p-2 rounded">
                            {test.message}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-right text-gray-500 font-mono text-sm">
                        {test.executionTimeMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" onClick={onClose}>Close & Return to Code</Button>
              {allPassed && (
                <Button variant="primary" onClick={() => navigate('/practice')}>Finish Assessment</Button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
};
