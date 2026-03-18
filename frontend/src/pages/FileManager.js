import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, Upload, Download, Trash2, File, FileText, Image, 
  Film, Music, Archive, Shield, ArrowLeft, Loader2, FolderOpen,
  HardDrive, Search, Grid, List
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Progress } from '../components/ui/progress';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import { filesAPI, contractsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  encryptFile,
  decryptFile,
  loadEncryptionKey,
  hasEncryptionKey,
  formatBytes
} from '../utils/encryption';

const FileManager = () => {
  const { contractId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  const [contract, setContract] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [encryptionKey, setEncryptionKey] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadData();
  }, [contractId, isAuthenticated, navigate]);

  const loadData = async () => {
    try {
      // Load encryption key
      if (hasEncryptionKey()) {
        const key = await loadEncryptionKey();
        setEncryptionKey(key);
      }

      const [contractData, filesData] = await Promise.all([
        contractsAPI.getOne(contractId),
        filesAPI.getAll(contractId)
      ]);
      setContract(contractData);
      setFiles(filesData);
    } catch (error) {
      toast.error('Failed to load files');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = useCallback(async (fileList) => {
    if (!encryptionKey) {
      toast.error('No encryption key found. Please generate one first.');
      navigate('/dashboard');
      return;
    }

    const filesToUpload = Array.from(fileList);
    setUploading(true);
    setUploadProgress(0);

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      try {
        setUploadProgress(((i) / filesToUpload.length) * 100);
        
        // Encrypt the file
        const { encryptedContent, iv, checksum } = await encryptFile(file, encryptionKey);
        
        // Upload encrypted file
        await filesAPI.upload({
          contract_id: contractId,
          filename: file.name,
          encrypted_filename: `${checksum.substring(0, 16)}.enc`,
          size_bytes: file.size,
          mime_type: file.type || 'application/octet-stream',
          encryption_iv: iv,
          checksum: checksum,
          encrypted_content: encryptedContent
        });

        setUploadProgress(((i + 1) / filesToUpload.length) * 100);
      } catch (error) {
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    toast.success(`${filesToUpload.length} file(s) uploaded and encrypted`);
    setUploading(false);
    loadData();
  }, [encryptionKey, contractId, navigate]);

  const handleDownload = async (file) => {
    if (!encryptionKey) {
      toast.error('No encryption key found');
      return;
    }

    try {
      toast.info('Downloading and decrypting...');
      
      const { encrypted_content, encryption_iv, mime_type, filename } = await filesAPI.download(
        contractId, 
        file.id
      );

      // Decrypt the file
      const decryptedBuffer = await decryptFile(encrypted_content, encryption_iv, encryptionKey);
      
      // Create download link
      const blob = new Blob([decryptedBuffer], { type: mime_type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success('File decrypted and downloaded');
    } catch (error) {
      toast.error('Failed to download file');
    }
  };

  const handleDelete = async (file) => {
    try {
      await filesAPI.delete(contractId, file.id);
      toast.success('File deleted');
      loadData();
    } catch (error) {
      toast.error('Failed to delete file');
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileUpload(files);
    }
  }, [handleFileUpload]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.startsWith('image/')) return <Image className="w-6 h-6" />;
    if (mimeType?.startsWith('video/')) return <Film className="w-6 h-6" />;
    if (mimeType?.startsWith('audio/')) return <Music className="w-6 h-6" />;
    if (mimeType?.includes('zip') || mimeType?.includes('archive')) return <Archive className="w-6 h-6" />;
    if (mimeType?.includes('text') || mimeType?.includes('document')) return <FileText className="w-6 h-6" />;
    return <File className="w-6 h-6" />;
  };

  const filteredFiles = files.filter(f => 
    f.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const usedStorage = contract ? (contract.used_gb || 0) : 0;
  const totalStorage = contract ? contract.allocated_gb : 0;
  const usagePercent = totalStorage > 0 ? (usedStorage / totalStorage) * 100 : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-vault-charcoal flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-vault-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-vault-charcoal">
      {/* Header */}
      <header className="border-b border-white/5 bg-vault-charcoal/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" onClick={() => navigate('/dashboard')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
              <div className="h-6 w-px bg-white/10" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-vault-green/10 flex items-center justify-center">
                  <HardDrive className="w-4 h-4 text-vault-green" />
                </div>
                <div>
                  <p className="font-cabinet font-bold text-white">{contract?.provider_name}</p>
                  <p className="text-xs text-zinc-500">{contract?.allocated_gb} GB Storage</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-zinc-500">Storage Used</p>
                <p className="font-mono text-vault-green">
                  {usedStorage.toFixed(2)} / {totalStorage} GB
                </p>
              </div>
              <div className="w-32">
                <Progress value={usagePercent} className="h-2" />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Encryption Status */}
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            encryptionKey ? 'bg-vault-green/10 border border-vault-green/30' : 'bg-red-500/10 border border-red-500/30'
          }`}>
            <Shield className={`w-5 h-5 ${encryptionKey ? 'text-vault-green' : 'text-red-500'}`} />
            <div>
              <p className={`font-medium ${encryptionKey ? 'text-vault-green' : 'text-red-500'}`}>
                {encryptionKey ? 'Encryption Active' : 'No Encryption Key'}
              </p>
              <p className="text-xs text-zinc-400">
                {encryptionKey 
                  ? 'All files are encrypted with AES-256-GCM before upload' 
                  : 'Generate an encryption key to upload files'}
              </p>
            </div>
          </div>

          {/* Upload Zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center mb-6 transition-all ${
              dragOver 
                ? 'border-vault-green bg-vault-green/5' 
                : 'border-white/10 hover:border-white/20'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            data-testid="upload-zone"
          >
            {uploading ? (
              <div className="space-y-4">
                <Loader2 className="w-12 h-12 mx-auto text-vault-green animate-spin" />
                <p className="text-white">Encrypting and uploading...</p>
                <Progress value={uploadProgress} className="max-w-xs mx-auto" />
              </div>
            ) : (
              <>
                <Upload className="w-12 h-12 mx-auto text-zinc-500 mb-4" />
                <p className="text-white mb-2">Drag and drop files here</p>
                <p className="text-zinc-500 text-sm mb-4">or</p>
                <label className="inline-block">
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileUpload(e.target.files)}
                    disabled={!encryptionKey}
                    data-testid="file-input"
                  />
                  <Button 
                    className="bg-vault-green text-black font-bold"
                    disabled={!encryptionKey}
                    asChild
                  >
                    <span>
                      <Upload className="w-4 h-4 mr-2" />
                      Browse Files
                    </span>
                  </Button>
                </label>
                <p className="text-xs text-zinc-500 mt-4">
                  Files are encrypted locally before upload. Max size: 100MB per file.
                </p>
              </>
            )}
          </div>

          {/* Files Header */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-cabinet text-xl font-bold text-white">
              Your Files ({files.length})
            </h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input
                  placeholder="Search files..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64 input-dark"
                  data-testid="search-files"
                />
              </div>
              <div className="flex border border-white/10 rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  className={viewMode === 'grid' ? 'bg-white/10' : ''}
                  onClick={() => setViewMode('grid')}
                >
                  <Grid className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className={viewMode === 'list' ? 'bg-white/10' : ''}
                  onClick={() => setViewMode('list')}
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Files Grid/List */}
          {filteredFiles.length === 0 ? (
            <div className="text-center py-16 solid-card rounded-xl">
              <FolderOpen className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
              <h3 className="font-cabinet text-xl font-bold text-white mb-2">No Files Yet</h3>
              <p className="text-zinc-400">Upload your first file to get started.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {filteredFiles.map((file) => (
                <FileCard 
                  key={file.id} 
                  file={file} 
                  onDownload={() => handleDownload(file)}
                  onDelete={() => handleDelete(file)}
                  getIcon={getFileIcon}
                />
              ))}
            </div>
          ) : (
            <div className="solid-card rounded-xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="text-left p-4 text-zinc-400 font-medium text-sm">Name</th>
                    <th className="text-left p-4 text-zinc-400 font-medium text-sm">Size</th>
                    <th className="text-left p-4 text-zinc-400 font-medium text-sm">Type</th>
                    <th className="text-left p-4 text-zinc-400 font-medium text-sm">Date</th>
                    <th className="text-right p-4 text-zinc-400 font-medium text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.map((file) => (
                    <FileRow 
                      key={file.id} 
                      file={file} 
                      onDownload={() => handleDownload(file)}
                      onDelete={() => handleDelete(file)}
                      getIcon={getFileIcon}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
};

const FileCard = ({ file, onDownload, onDelete, getIcon }) => (
  <div className="solid-card rounded-xl p-4 group hover:border-vault-green/50 transition-all" data-testid={`file-${file.id}`}>
    <div className="aspect-square bg-vault-subtle rounded-lg flex items-center justify-center mb-3 relative">
      <div className="text-zinc-500">{getIcon(file.mime_type)}</div>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={onDownload}>
          <Download className="w-3 h-3" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-500">
              <Trash2 className="w-3 h-3" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete File</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{file.filename}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-red-500 hover:bg-red-600">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
    <p className="text-white text-sm truncate mb-1">{file.filename}</p>
    <div className="flex items-center gap-2">
      <Lock className="w-3 h-3 text-vault-green" />
      <span className="text-xs text-zinc-500">{formatBytes(file.size_bytes)}</span>
    </div>
  </div>
);

const FileRow = ({ file, onDownload, onDelete, getIcon }) => (
  <tr className="border-b border-white/5 hover:bg-white/5" data-testid={`file-row-${file.id}`}>
    <td className="p-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-vault-subtle flex items-center justify-center text-zinc-500">
          {getIcon(file.mime_type)}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-white">{file.filename}</span>
          <Lock className="w-3 h-3 text-vault-green" />
        </div>
      </div>
    </td>
    <td className="p-4 text-zinc-400 font-mono text-sm">{formatBytes(file.size_bytes)}</td>
    <td className="p-4 text-zinc-400 text-sm">{file.mime_type || 'Unknown'}</td>
    <td className="p-4 text-zinc-400 text-sm">{new Date(file.created_at).toLocaleDateString()}</td>
    <td className="p-4 text-right">
      <div className="flex items-center justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onDownload}>
          <Download className="w-4 h-4" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="ghost" className="text-red-500">
              <Trash2 className="w-4 h-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete File</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{file.filename}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-red-500 hover:bg-red-600">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </td>
  </tr>
);

export default FileManager;
