/* Minimal renderer for the IN — BEAU page: {{ hole }} bindings and <sc-if> blocks, patched in place. */
(function(){
  var HOLE=/\{\{\s*([\w.$]+)\s*\}\}/g;
  function get(v,k){return k.split('.').reduce(function(o,p){return o==null?o:o[p];},v);}
  function fill(t,v){return t.replace(HOLE,function(_,k){var x=get(v,k);return x==null?'':String(x);});}
  function Scope(){this.b=[];this.ifs=[];}
  var vals={};
  function compile(node,scope){
    if(node.nodeType===3){
      if(HOLE.test(node.nodeValue)){HOLE.lastIndex=0;var t=node.nodeValue;scope.b.push(function(v){var s=fill(t,v);if(node.nodeValue!==s)node.nodeValue=s;});}
      HOLE.lastIndex=0;return;
    }
    if(node.nodeType!==1)return;
    if(node.tagName==='SC-IF'){
      var key=(node.getAttribute('value')||'').replace(/[{}\s]/g,'');
      var anchor=document.createComment('if '+key), tpl=document.createElement('template');
      while(node.firstChild)tpl.content.appendChild(node.firstChild);
      node.parentNode.replaceChild(anchor,node);
      var blk={key:key,anchor:anchor,tpl:tpl,nodes:null,scope:null};
      scope.ifs.push(blk);return;
    }
    Array.prototype.slice.call(node.attributes).forEach(function(a){
      var n=a.name,t=a.value;
      if(t.indexOf('{{')<0)return;
      if(/^(data-dc-)?on/i.test(n)){
        var fk=t.replace(/[{}\s]/g,''), ev=n.replace(/^data-dc-/,'').slice(2).toLowerCase();
        node.removeAttribute(n);
        node.addEventListener(ev,function(e){var f=get(vals,fk);if(typeof f==='function')f(e);});
        return;
      }
      if(n==='disabled'){node.removeAttribute(n);scope.b.push(function(v){node.disabled=fill(t,v)==='true';});return;}
      var tn=n==='data-dc-src'?'src':n;if(tn!==n)node.removeAttribute(n);
      scope.b.push(function(v){var s=fill(t,v);if(node.getAttribute(tn)!==s)node.setAttribute(tn,s);});
    });
    Array.prototype.slice.call(node.childNodes).forEach(function(c){compile(c,scope);});
  }
  function update(scope,v){
    scope.b.forEach(function(f){f(v);});
    scope.ifs.forEach(function(blk){
      var on=!!get(v,blk.key);
      if(on&&!blk.nodes){
        var frag=blk.tpl.content.cloneNode(true),sc=new Scope();
        Array.prototype.slice.call(frag.childNodes).forEach(function(c){compile(c,sc);});
        blk.nodes=Array.prototype.slice.call(frag.childNodes);blk.scope=sc;
        blk.anchor.parentNode.insertBefore(frag,blk.anchor.nextSibling);
        update(sc,v);
        blk.nodes.forEach(function(n){if(n.querySelector){var af=n.matches('[data-dc-autofocus]')?n:n.querySelector('[data-dc-autofocus]');if(af)setTimeout(function(){af.focus();},0);}});
      }else if(!on&&blk.nodes){
        blk.nodes.forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);});blk.nodes=null;blk.scope=null;
      }else if(on&&blk.nodes){update(blk.scope,v);}
    });
  }
  window.DCLogic=function(props){this.props=props||{};this.state={};};
  window.DCLogic.prototype.setState=function(o){Object.assign(this.state,o);window.__dcRender();};
  window.__dcMount=function(root,Comp){
    var c=new Comp({}),scope=new Scope();window.__dc=c;
    Array.prototype.slice.call(root.childNodes).forEach(function(n){compile(n,scope);});
    var busy=false,again=false;
    window.__dcRender=function(){if(busy){again=true;return;}busy=true;try{do{again=false;vals=c.renderVals();update(scope,vals);}while(again);}finally{busy=false;}};
    window.__dcRender();
  };
})();
