/**
 * Mosa3ed - Media Uploader Service Script (English Version)
 * Handles file conversion to direct Cloudflare R2 links & manages daily limits.
 */

(function() {
    const CLOUDFLARE_WORKER_URL = 'https://sweet-sky-0609.ayoubma2005m.workers.dev/';
    
    // Free Limits
    const FREE_LIMITS = {
        image: { maxCount: 10, maxSizeMB: 5 },
        video: { maxCount: 5, maxSizeMB: 30 }
    };

    let currentService = 'image';
    
    // DOM Elements
    const serviceTypeBtns = document.querySelectorAll('.service-type-btn');
    const fileInput = document.getElementById('fileInput');
    const fileDropArea = document.getElementById('fileDropArea');
    const fileDropText = document.getElementById('fileDropText');
    const fileTypeHint = document.getElementById('fileTypeHint');
    const uploadIcon = document.getElementById('uploadIcon');
    const previewContainer = document.getElementById('previewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const videoPreview = document.getElementById('videoPreview');
    const btnRemoveFile = document.getElementById('btnRemoveFile');
    const fileInfo = document.getElementById('fileInfo');
    const uploadFileBtn = document.getElementById('uploadFileBtn');
    const progressBar = document.getElementById('progressBar');
    const progressBarFill = document.getElementById('progressBarFill');
    const speedInfo = document.getElementById('speedInfo');
    const errorMessage = document.getElementById('errorMessage');
    const resultGroup = document.getElementById('resultGroup');
    const generatedUrl = document.getElementById('generatedUrl');
    const copyBtn = document.getElementById('copyBtn');
    const openLinkBtn = document.getElementById('openLinkBtn');
    const newUploadBtn = document.getElementById('newUploadBtn');
    
    let selectedFile = null;
    let previewUrl = null;
    let lastUploadedUrl = '';

    // Usage tracking via LocalStorage
    function getTodayKey() {
        const today = new Date().toISOString().split('T')[0];
        return `mosa3ed_usage_${today}`;
    }

    function getUsage() {
        const data = localStorage.getItem(getTodayKey());
        return data ? JSON.parse(data) : { image: 0, video: 0 };
    }

    function incrementUsage(type) {
        const usage = getUsage();
        usage[type] = (usage[type] || 0) + 1;
        localStorage.setItem(getTodayKey(), JSON.stringify(usage));
    }

    // Toggle Image / Video
    serviceTypeBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            serviceTypeBtns.forEach(b => {
                b.classList.remove('active', 'btn-primary');
                b.classList.add('btn-outline');
            });
            this.classList.remove('btn-outline');
            this.classList.add('active', 'btn-primary');
            
            currentService = this.dataset.service;
            
            if (currentService === 'image') {
                fileInput.setAttribute('accept', 'image/*');
                fileTypeHint.textContent = `JPG, PNG, GIF, WebP (Up to ${FREE_LIMITS.image.maxSizeMB}MB)`;
            } else {
                fileInput.setAttribute('accept', 'video/*');
                fileTypeHint.textContent = `MP4, WebM, MOV (Up to ${FREE_LIMITS.video.maxSizeMB}MB)`;
            }
            
            resetFileUpload();
        });
    });

    // Drag and Drop listeners
    fileDropArea.addEventListener('click', (e) => {
        if (e.target.closest('#btnRemoveFile') || e.target.closest('video')) return;
        fileInput.click();
    });
    
    fileDropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileDropArea.style.background = 'rgba(37, 99, 235, 0.08)';
    });
    
    fileDropArea.addEventListener('dragleave', () => {
        fileDropArea.style.background = 'rgba(37, 99, 235, 0.03)';
    });
    
    fileDropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        fileDropArea.style.background = 'rgba(37, 99, 235, 0.03)';
        if (e.dataTransfer.files.length > 0) handleFileSelect(e.dataTransfer.files[0]);
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleFileSelect(e.target.files[0]);
    });

    btnRemoveFile.addEventListener('click', (e) => {
        e.stopPropagation();
        resetFileUpload();
    });

    // Handle File Validation
    function handleFileSelect(file) {
        errorMessage.style.display = 'none';
        const usage = getUsage();

        if (usage[currentService] >= FREE_LIMITS[currentService].maxCount) {
            showError(`Daily limit reached for this type (${FREE_LIMITS[currentService].maxCount} conversions/day). Please try again tomorrow.`);
            return;
        }
        
        if (currentService === 'image') {
            if (!file.type.startsWith('image/')) {
                showError('Please select a valid image file.');
                return;
            }
            if (file.size > FREE_LIMITS.image.maxSizeMB * 1024 * 1024) {
                showError(`Maximum image size is ${FREE_LIMITS.image.maxSizeMB}MB.`);
                return;
            }
        }

        if (currentService === 'video') {
            if (!file.type.startsWith('video/')) {
                showError('Please select a valid video file.');
                return;
            }
            if (file.size > FREE_LIMITS.video.maxSizeMB * 1024 * 1024) {
                showError(`Maximum video size is ${FREE_LIMITS.video.maxSizeMB}MB.`);
                return;
            }
        }
        
        selectedFile = file;
        if (previewUrl) URL.revokeObjectURL(previewUrl);

        imagePreview.style.display = 'none';
        videoPreview.style.display = 'none';
        previewUrl = URL.createObjectURL(file);
        
        previewContainer.style.display = 'block';
        if (currentService === 'image') {
            imagePreview.src = previewUrl;
            imagePreview.style.display = 'inline-block';
        } else {
            videoPreview.src = previewUrl;
            videoPreview.style.display = 'inline-block';
        }
        
        fileInfo.textContent = `${file.name} (${formatFileSize(file.size)})`;
        fileInfo.style.display = 'block';
        fileDropText.textContent = 'File selected successfully ✓';
        uploadIcon.className = 'fa-solid fa-file-circle-check';
        uploadFileBtn.disabled = false;
    }

    function resetFileUpload() {
        selectedFile = null;
        if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
        fileInput.value = '';
        previewContainer.style.display = 'none';
        imagePreview.style.display = 'none';
        videoPreview.style.display = 'none';
        fileInfo.style.display = 'none';
        fileDropText.textContent = 'Drag and drop file here or click to browse';
        uploadIcon.className = 'fa-solid fa-cloud-arrow-up';
        uploadFileBtn.disabled = true;
        progressBar.style.display = 'none';
        speedInfo.style.display = 'none';
        errorMessage.style.display = 'none';
        resultGroup.style.display = 'none';
        lastUploadedUrl = '';
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
    }

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / 1048576).toFixed(2) + ' MB';
    }

    // Upload Request to Cloudflare Worker
    async function uploadFileToCloudflareR2(file) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            let startTime = Date.now();
            let lastLoaded = 0;
            
            xhr.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    const percent = (e.loaded / e.total) * 100;
                    progressBarFill.style.width = percent + '%';
                    const elapsed = (Date.now() - startTime) / 1000;
                    if (elapsed > 0) {
                        const speed = (e.loaded - lastLoaded) / elapsed;
                        lastLoaded = e.loaded;
                        startTime = Date.now();
                        speedInfo.textContent = `Speed: ${formatFileSize(speed)}/s | ${percent.toFixed(1)}%`;
                        speedInfo.style.display = 'block';
                    }
                }
            });

            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        if (response.url) {
                            resolve({ url: response.url });
                        } else {
                            reject(new Error(response.error || 'Upload failed'));
                        }
                    } catch(e) {
                        reject(new Error('Invalid server response'));
                    }
                } else {
                    reject(new Error('Connection to Cloudflare R2 failed'));
                }
            });

            xhr.addEventListener('error', () => reject(new Error('Server communication error')));

            xhr.open('POST', CLOUDFLARE_WORKER_URL);
            xhr.setRequestHeader('Content-Type', file.type);
            xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
            
            xhr.send(file);
        });
    }

    // Convert Button Click
    uploadFileBtn.addEventListener('click', async function() {
        if (!selectedFile) return;
        uploadFileBtn.disabled = true;
        uploadFileBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Converting & Uploading...';
        progressBar.style.display = 'block';
        resultGroup.style.display = 'none';
        
        try {
            const result = await uploadFileToCloudflareR2(selectedFile);
            lastUploadedUrl = result.url;
            
            incrementUsage(currentService);

            generatedUrl.textContent = lastUploadedUrl;
            resultGroup.style.display = 'block';
            resultGroup.scrollIntoView({ behavior: 'smooth' });
            
            setTimeout(() => {
                progressBar.style.display = 'none';
                speedInfo.style.display = 'none';
            }, 1000);
            
        } catch (error) {
            showError(error.message);
            progressBar.style.display = 'none';
            speedInfo.style.display = 'none';
        } finally {
            uploadFileBtn.disabled = false;
            uploadFileBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Convert File Now';
        }
    });

    // Copy Link
    copyBtn.addEventListener('click', function() {
        if (!lastUploadedUrl) return;
        navigator.clipboard.writeText(lastUploadedUrl).then(() => {
            copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
            setTimeout(() => { 
                copyBtn.innerHTML = '<i class="fa-solid fa-copy"></i> Copy Link'; 
            }, 2000);
        });
    });

    // Open Link
    openLinkBtn.addEventListener('click', function() {
        if (!lastUploadedUrl) return;
        window.open(lastUploadedUrl, '_blank');
    });

    // Convert New File
    newUploadBtn.addEventListener('click', function() {
        resetFileUpload();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

})();