// Content script for extracting webpage content
(function() {
  'use strict';

  // Extract clean text content from the page
  function extractPageContent() {
    // Priority selectors for main content
    const mainContentSelectors = [
      'article',
      'main',
      '[role="main"]',
      '.article-content',
      '.post-content',
      '.entry-content',
      '.content',
      '#content',
      '.article-body',
      '.story-body'
    ];

    // Elements to exclude
    const excludeSelectors = [
      'nav',
      'header',
      'footer',
      'aside',
      '.sidebar',
      '.advertisement',
      '.ad',
      '.ads',
      '.social-share',
      '.comments',
      '.related-posts',
      '.navigation',
      '.menu',
      '.nav',
      'script',
      'style',
      'noscript',
      'iframe',
      '[role="navigation"]',
      '[role="banner"]',
      '[role="contentinfo"]'
    ];

    let content = '';
    let mainElement = null;

    // Try to find main content area
    for (const selector of mainContentSelectors) {
      mainElement = document.querySelector(selector);
      if (mainElement) {
        break;
      }
    }

    // If no main content area found, use body
    if (!mainElement) {
      mainElement = document.body;
    }

    // Clone the element to avoid modifying the actual page
    const clonedElement = mainElement.cloneNode(true);

    // Remove excluded elements
    excludeSelectors.forEach(selector => {
      const elements = clonedElement.querySelectorAll(selector);
      elements.forEach(el => el.remove());
    });

    // Extract text content
    content = extractTextFromElement(clonedElement);

    // Clean up the content
    content = cleanContent(content);

    return {
      title: document.title || '',
      url: window.location.href,
      content: content
    };
  }

  // Extract text from an element while preserving some structure
  function extractTextFromElement(element) {
    let text = '';
    const blockElements = ['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'PRE', 'TD', 'TH'];

    function traverse(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const trimmedText = node.textContent.trim();
        if (trimmedText) {
          text += trimmedText + ' ';
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Skip hidden elements
        const style = window.getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return;
        }

        // Add line break before block elements
        if (blockElements.includes(node.tagName)) {
          text += '\n';
        }

        // Traverse children
        for (const child of node.childNodes) {
          traverse(child);
        }

        // Add line break after block elements
        if (blockElements.includes(node.tagName)) {
          text += '\n';
        }
      }
    }

    traverse(element);
    return text;
  }

  // Clean and normalize the extracted content
  function cleanContent(text) {
    return text
      // Replace multiple spaces with single space
      .replace(/[ \t]+/g, ' ')
      // Replace multiple newlines with double newline
      .replace(/\n\s*\n/g, '\n\n')
      // Trim each line
      .split('\n')
      .map(line => line.trim())
      .join('\n')
      // Remove empty lines at start and end
      .trim()
      // Limit consecutive newlines to 2
      .replace(/\n{3,}/g, '\n\n');
  }

  // Execute extraction and send result back
  const result = extractPageContent();

  // Return the result (will be captured by executeScript)
  result;
})();
